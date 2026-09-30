import { NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";
import { verifyUserAuth } from "@/lib/server/auth";
import {
  isValidId,
  isValidBookingStatus,
  isValidStatusTransition,
  AllowedBookingStatus,
} from "@/lib/validation";
import { FieldValue } from "firebase-admin/firestore";
import { Booking, Salon } from "@/types";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: bookingId } = await params;
    if (!bookingId || !isValidId(bookingId)) {
      return NextResponse.json({ error: "Invalid booking ID" }, { status: 400 });
    }

    const auth = await verifyUserAuth(request);
    if (!auth.authenticated || !auth.uid || !auth.role) {
      return NextResponse.json(
        { error: auth.error || "Authentication required" },
        { status: auth.statusCode || 401 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    const { status: nextStatus } = body;
    if (!isValidBookingStatus(nextStatus)) {
      return NextResponse.json({ error: "Invalid booking status" }, { status: 400 });
    }

    const userId = auth.uid;
    const userRole = auth.role;

    const adminDb = getAdminDb();
    const bookingRef = adminDb.collection("bookings").doc(bookingId);

    const result = await adminDb.runTransaction(async (transaction) => {
      // 1. Fetch current booking inside transaction
      const bookingDoc = await transaction.get(bookingRef);
      if (!bookingDoc.exists) {
        throw new Error("BOOKING_NOT_FOUND");
      }

      const booking = bookingDoc.data() as Booking;
      const currentStatus = booking.status as AllowedBookingStatus;

      // 2. Authorization & Ownership Checks
      if (userRole === "customer") {
        if (booking.customerId !== userId) {
          throw new Error("FORBIDDEN_NOT_BOOKING_OWNER");
        }
      } else if (userRole === "salon") {
        // Verify user owns the salon for this booking
        const salonDoc = await transaction.get(
          adminDb.collection("salons").doc(booking.salonId)
        );
        if (!salonDoc.exists) {
          throw new Error("SALON_NOT_FOUND");
        }
        const salon = salonDoc.data() as Salon;
        if (salon.ownerId !== userId) {
          throw new Error("FORBIDDEN_NOT_SALON_OWNER");
        }
      }

      // 3. State Machine Transition Check
      const isTransitionAllowed = isValidStatusTransition(
        currentStatus,
        nextStatus as AllowedBookingStatus,
        userRole
      );

      if (!isTransitionAllowed) {
        throw new Error(`INVALID_TRANSITION:${currentStatus}->${nextStatus}`);
      }

      // 4. Update Booking document (ONLY status and updatedAt - immutable snapshots preserved)
      transaction.update(bookingRef, {
        status: nextStatus,
        updatedAt: FieldValue.serverTimestamp(),
      });

      // 5. Atomic Release of Calendar Lock (if cancelled or rejected)
      if (nextStatus === "cancelled" || nextStatus === "rejected") {
        if (booking.stylistId && booking.date) {
          const calendarRef = adminDb
            .collection("stylists")
            .doc(booking.stylistId)
            .collection("calendar")
            .doc(booking.date);

          const calendarDoc = await transaction.get(calendarRef);
          if (calendarDoc.exists) {
            const intervals = calendarDoc.data()?.reservedIntervals || [];
            // Mark the interval inactive or remove from active set
            const updatedIntervals = intervals.map(
              (item: { bookingId: string; status: string }) =>
                item.bookingId === bookingId
                  ? { ...item, status: nextStatus }
                  : item
            );

            transaction.update(calendarRef, {
              reservedIntervals: updatedIntervals,
              updatedAt: FieldValue.serverTimestamp(),
            });
          }
        }
      }

      return { bookingId, previousStatus: currentStatus, newStatus: nextStatus };
    });

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : "Internal error";

    if (errMessage === "BOOKING_NOT_FOUND") {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }
    if (errMessage.startsWith("FORBIDDEN")) {
      return NextResponse.json(
        { error: "Forbidden: You do not have permission to modify this booking" },
        { status: 403 }
      );
    }
    if (errMessage.startsWith("INVALID_TRANSITION")) {
      return NextResponse.json(
        { error: `Illegal status transition: ${errMessage.split(":")[1]}` },
        { status: 422 }
      );
    }

    console.error("[Booking Status Update Error]:", errMessage);
    return NextResponse.json(
      { error: `Status update failed: ${errMessage}` },
      { status: 500 }
    );
  }
}
