import { NextResponse } from "next/server";
import { verifyAdminAuth } from "@/lib/server/auth";
import { getAdminDb } from "@/lib/firebase/admin";
import { isValidId, isValidSalonStatus } from "@/lib/validation";

/**
 * GET /api/admin/salons
 * Privileged endpoint to list all salons (pending, approved, rejected).
 * Requires verified Firebase ID token belonging to an authorized admin.
 */
export async function GET(request: Request) {
  const auth = await verifyAdminAuth(request);
  if (!auth.authenticated) {
    return NextResponse.json({ error: auth.error }, { status: auth.statusCode || 401 });
  }

  try {
    const adminDb = getAdminDb();
    const snapshot = await adminDb.collection("salons").get();
    const salons = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : data.createdAt,
      };
    });

    return NextResponse.json({ salons });
  } catch (error: unknown) {
    const err = error instanceof Error ? error.message : "Failed to fetch salons";
    console.error("[Admin API] Failed to fetch salons:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/**
 * PATCH /api/admin/salons
 * Privileged endpoint to update salon status (approve, reject, set pending).
 * Explicit input validation on allowed fields.
 */
export async function PATCH(request: Request) {
  const auth = await verifyAdminAuth(request);
  if (!auth.authenticated) {
    return NextResponse.json({ error: auth.error }, { status: auth.statusCode || 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Request body must be an object" }, { status: 400 });
  }

  const { salonId, status } = body as { salonId?: unknown; status?: unknown };

  if (!isValidId(salonId)) {
    return NextResponse.json({ error: "Invalid or missing 'salonId'" }, { status: 400 });
  }

  if (typeof status !== "string" || !isValidSalonStatus(status)) {
    return NextResponse.json(
      { error: "Invalid status. Allowed values are 'pending', 'approved', 'rejected'." },
      { status: 400 }
    );
  }

  try {
    const adminDb = getAdminDb();
    const salonRef = adminDb.collection("salons").doc(salonId);
    const docSnap = await salonRef.get();

    if (!docSnap.exists) {
      return NextResponse.json({ error: "Salon not found" }, { status: 404 });
    }

    // Explicitly update only the status field and audit timestamp
    await salonRef.update({
      status,
      statusUpdatedAt: new Date(),
      statusUpdatedBy: auth.uid,
    });

    return NextResponse.json({
      success: true,
      salonId,
      status,
      message: `Salon status updated to '${status}'.`,
    });
  } catch (error: unknown) {
    const err = error instanceof Error ? error.message : "Failed to update salon status";
    console.error("[Admin API] Failed to update salon status:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
