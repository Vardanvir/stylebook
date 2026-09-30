import { NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";
import { verifyUserAuth } from "@/lib/server/auth";
import {
  isValidDateString,
  isValidTimeString,
  isValidId,
  timeToMinutes,
  minutesToTime,
  intervalsOverlap,
  sanitizeString,
} from "@/lib/validation";
import { getNowIST, getDayKeyIST } from "@/lib/availability";
import { FieldValue } from "firebase-admin/firestore";
import { Salon, Stylist, Service, BlockedSlot } from "@/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    // 1. Authenticate Customer
    const auth = await verifyUserAuth(request);
    if (!auth.authenticated || !auth.uid) {
      return NextResponse.json(
        { error: auth.error || "Authentication required to book an appointment" },
        { status: auth.statusCode || 401 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    const {
      salonId,
      stylistId,
      serviceId,
      date,
      startTime,
      customerName,
      customerPhone,
      customerEmail,
      serviceNote,
      notes,
    } = body;

    // 2. Validate IDs and format
    if (!isValidId(salonId)) {
      return NextResponse.json({ error: "Invalid or missing salonId" }, { status: 400 });
    }
    if (!isValidId(stylistId)) {
      return NextResponse.json({ error: "Invalid or missing stylistId" }, { status: 400 });
    }
    if (!isValidId(serviceId)) {
      return NextResponse.json({ error: "Invalid or missing serviceId" }, { status: 400 });
    }
    if (!isValidDateString(date)) {
      return NextResponse.json({ error: "Invalid date format (expected YYYY-MM-DD)" }, { status: 400 });
    }
    if (!isValidTimeString(startTime)) {
      return NextResponse.json({ error: "Invalid startTime format (expected HH:mm)" }, { status: 400 });
    }

    const adminDb = getAdminDb();

    // 3. Validate Salon
    const salonDoc = await adminDb.collection("salons").doc(salonId).get();
    if (!salonDoc.exists) {
      return NextResponse.json({ error: "Salon not found" }, { status: 404 });
    }
    const salon = salonDoc.data() as Salon;
    if (salon.status !== "approved") {
      return NextResponse.json({ error: "Salon is not currently approved for bookings" }, { status: 400 });
    }

    // 4. Validate Stylist
    const stylistDoc = await adminDb.collection("stylists").doc(stylistId).get();
    if (!stylistDoc.exists) {
      return NextResponse.json({ error: "Stylist not found" }, { status: 404 });
    }
    const stylist = stylistDoc.data() as Stylist;
    if (!stylist.isActive) {
      return NextResponse.json({ error: "Stylist is currently inactive" }, { status: 400 });
    }
    if (stylist.salonId !== salonId) {
      return NextResponse.json({ error: "Stylist does not belong to the specified salon" }, { status: 400 });
    }

    // 5. Validate Service
    const serviceDoc = await adminDb.collection("services").doc(serviceId).get();
    if (!serviceDoc.exists) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }
    const service = serviceDoc.data() as Service;
    if (!service.active) {
      return NextResponse.json({ error: "Selected service is no longer active" }, { status: 400 });
    }
    if (service.salonId !== salonId) {
      return NextResponse.json({ error: "Service does not belong to this salon" }, { status: 400 });
    }
    if (service.durationMinutes <= 0 || service.price <= 0) {
      return NextResponse.json({ error: "Service configuration is invalid (price or duration)" }, { status: 400 });
    }

    // 6. Timezone & Operating Hours Validation (IST)
    const nowIST = getNowIST();
    if (date < nowIST.dateStr) {
      return NextResponse.json({ error: "Cannot book appointments in the past" }, { status: 400 });
    }

    const startMin = timeToMinutes(startTime);
    const endMin = startMin + service.durationMinutes;
    const endTime = minutesToTime(endMin);

    if (date === nowIST.dateStr && startMin < nowIST.minutesNow + 15) {
      return NextResponse.json(
        { error: "Appointments for today must be booked at least 15 minutes in advance" },
        { status: 400 }
      );
    }

    const dayKey = getDayKeyIST(date);
    const salonHours = salon.workingHours?.[dayKey];
    if (!salonHours || !salonHours.isOpen) {
      return NextResponse.json({ error: `Salon is closed on ${dayKey.toUpperCase()}` }, { status: 400 });
    }

    const stylistWorkingDays = stylist.workingDays?.map((d) => d.toLowerCase()) || [];
    if (!stylistWorkingDays.includes(dayKey)) {
      return NextResponse.json({ error: `Stylist does not work on ${dayKey.toUpperCase()}` }, { status: 400 });
    }

    const salonOpenMin = timeToMinutes(salonHours.open);
    const salonCloseMin = timeToMinutes(salonHours.close);
    const stylistStartMin = timeToMinutes(stylist.workingHours.start);
    const stylistEndMin = timeToMinutes(stylist.workingHours.end);

    const windowStart = Math.max(salonOpenMin, stylistStartMin);
    const windowEnd = Math.min(salonCloseMin, stylistEndMin);

    if (startMin < windowStart || endMin > windowEnd) {
      return NextResponse.json(
        { error: `Requested service (${service.durationMinutes} mins) finishes outside operating hours (${minutesToTime(windowStart)}–${minutesToTime(windowEnd)})` },
        { status: 400 }
      );
    }

    // 7. Check Blocked Slots (salon-wide or stylist-specific)
    const blockedSnap = await adminDb
      .collection("blocked_slots")
      .where("salonId", "==", salonId)
      .where("date", "==", date)
      .get();

    for (const bDoc of blockedSnap.docs) {
      const bSlot = bDoc.data() as BlockedSlot;
      const isSalonWide = !bSlot.stylistId || bSlot.stylistId.trim() === "";
      const isThisStylist = bSlot.stylistId === stylistId;

      if (isSalonWide || isThisStylist) {
        const bsStart = timeToMinutes(bSlot.startTime);
        const bsEnd = timeToMinutes(bSlot.endTime);
        if (intervalsOverlap(startMin, endMin, bsStart, bsEnd)) {
          return NextResponse.json(
            { error: `Requested time slot overlaps with a blocked period: ${bSlot.reason || "Unavailable"}` },
            { status: 409 }
          );
        }
      }
    }

    // 8. Atomic Reservation & Booking Creation Transaction
    // Concurrency Lock: stylists/{stylistId}/calendar/{date}
    const calendarRef = adminDb
      .collection("stylists")
      .doc(stylistId)
      .collection("calendar")
      .doc(date);

    const newBookingRef = adminDb.collection("bookings").doc();

    const createdBooking = await adminDb.runTransaction(async (transaction) => {
      const calendarDoc = await transaction.get(calendarRef);
      const reservedIntervals = calendarDoc.exists
        ? (calendarDoc.data()?.reservedIntervals || [])
        : [];

      // Check active intervals: pending or accepted bookings reserve the slot
      for (const interval of reservedIntervals) {
        if (interval.status === "pending" || interval.status === "accepted") {
          const busyStart = timeToMinutes(interval.startTime);
          const busyEnd = timeToMinutes(interval.endTime);
          if (intervalsOverlap(startMin, endMin, busyStart, busyEnd)) {
            throw new Error("SLOT_ALREADY_BOOKED");
          }
        }
      }

      // Safe snapshot preparation
      const resolvedCustomerName =
        sanitizeString(customerName, 100) ||
        auth.decodedToken?.name ||
        "Customer";

      const resolvedCustomerPhone = sanitizeString(customerPhone, 20) || "";
      const resolvedCustomerEmail = sanitizeString(customerEmail, 100) || auth.email || "";
      const resolvedNote = sanitizeString(serviceNote || notes, 500) || "";

      const bookingRecord = {
        id: newBookingRef.id,
        // Ownership IDs
        customerId: auth.uid,
        salonId,
        stylistId,
        serviceId,

        // Canonical Snapshots (Phase 3/4 Immutable)
        customerNameSnapshot: resolvedCustomerName,
        salonNameSnapshot: salon.name,
        stylistNameSnapshot: stylist.name,
        serviceNameSnapshot: service.name,
        servicePrice: service.price,
        serviceDurationMinutes: service.durationMinutes,

        // Legacy compatibility fields
        customerName: resolvedCustomerName,
        customerEmail: resolvedCustomerEmail,
        customerPhone: resolvedCustomerPhone,
        stylistName: stylist.name,

        // Scheduling
        date,
        timeSlot: startTime,
        startTime,
        endTime,

        // Status & Notes
        status: "pending",
        serviceNote: resolvedNote,
        notes: resolvedNote,

        // Timestamps
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      };

      const newInterval = {
        bookingId: newBookingRef.id,
        startTime,
        endTime,
        serviceId,
        status: "pending",
      };

      // Atomically write both booking and calendar lock reservation
      transaction.set(newBookingRef, bookingRecord);

      const activeOnlyIntervals = reservedIntervals.filter(
        (i: { status: string }) => i.status === "pending" || i.status === "accepted"
      );

      transaction.set(
        calendarRef,
        {
          stylistId,
          date,
          reservedIntervals: [...activeOnlyIntervals, newInterval],
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );

      return bookingRecord;
    });

    return NextResponse.json(
      {
        success: true,
        bookingId: newBookingRef.id,
        booking: createdBooking,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : "Internal server error";

    if (errMessage === "SLOT_ALREADY_BOOKED") {
      return NextResponse.json(
        { error: "The selected time slot has just been reserved by another customer. Please choose a different time." },
        { status: 409 }
      );
    }

    console.error("[Booking Creation Error]:", errMessage);
    return NextResponse.json(
      { error: `Booking creation failed: ${errMessage}` },
      { status: 500 }
    );
  }
}
