import { NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";
import { calculateAvailableSlots } from "@/lib/availability";
import { isValidDateString, isValidId } from "@/lib/validation";
import { Salon, Stylist, Service, Booking, BlockedSlot } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const stylistId = searchParams.get("stylistId");
    const serviceId = searchParams.get("serviceId");
    const date = searchParams.get("date");

    if (!stylistId || !isValidId(stylistId)) {
      return NextResponse.json(
        { error: "Invalid or missing stylistId parameter" },
        { status: 400 }
      );
    }
    if (!serviceId || !isValidId(serviceId)) {
      return NextResponse.json(
        { error: "Invalid or missing serviceId parameter" },
        { status: 400 }
      );
    }
    if (!date || !isValidDateString(date)) {
      return NextResponse.json(
        { error: "Invalid or missing date parameter (expected YYYY-MM-DD)" },
        { status: 400 }
      );
    }

    const adminDb = getAdminDb();

    // 1. Fetch Stylist
    const stylistDoc = await adminDb.collection("stylists").doc(stylistId).get();
    if (!stylistDoc.exists) {
      return NextResponse.json({ error: "Stylist not found" }, { status: 404 });
    }
    const stylist = { id: stylistDoc.id, ...stylistDoc.data() } as Stylist;

    // 2. Fetch Salon
    const salonDoc = await adminDb.collection("salons").doc(stylist.salonId).get();
    if (!salonDoc.exists) {
      return NextResponse.json({ error: "Salon not found" }, { status: 404 });
    }
    const salon = { id: salonDoc.id, ...salonDoc.data() } as Salon;

    // 3. Fetch Service
    const serviceDoc = await adminDb.collection("services").doc(serviceId).get();
    if (!serviceDoc.exists) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }
    const service = { id: serviceDoc.id, ...serviceDoc.data() } as Service;

    if (service.salonId !== salon.id) {
      return NextResponse.json(
        { error: "Service does not belong to this stylist's salon" },
        { status: 400 }
      );
    }

    // 4. Fetch Existing Bookings for this stylist on requested date
    const bookingsSnap = await adminDb
      .collection("bookings")
      .where("stylistId", "==", stylistId)
      .where("date", "==", date)
      .where("status", "in", ["pending", "accepted"])
      .get();

    const existingBookings = bookingsSnap.docs.map((doc) => doc.data() as Booking);

    // 5. Fetch Blocked Slots for this salon on requested date
    const blockedSnap = await adminDb
      .collection("blocked_slots")
      .where("salonId", "==", salon.id)
      .where("date", "==", date)
      .get();

    const blockedSlots = blockedSnap.docs.map((doc) => doc.data() as BlockedSlot);

    // 6. Calculate available slots using the shared availability engine
    const availability = calculateAvailableSlots({
      salon,
      stylist,
      service,
      dateStr: date,
      existingBookings,
      blockedSlots,
    });

    return NextResponse.json({
      success: true,
      data: availability,
    });
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : "Internal server error";
    console.error("[Availability API Error]:", errMessage);
    return NextResponse.json(
      { error: `Failed to calculate availability: ${errMessage}` },
      { status: 500 }
    );
  }
}
