import { NextResponse } from "next/server";
import { verifyAdminAuth } from "@/lib/server/auth";
import { getAdminDb, getAdminAuth } from "@/lib/firebase/admin";
import { isValidId } from "@/lib/validation";

/**
 * GET /api/admin/users
 * Privileged endpoint to list all users.
 * Requires verified Firebase ID token belonging to an authorized admin.
 */
export async function GET(request: Request) {
  const auth = await verifyAdminAuth(request);
  if (!auth.authenticated) {
    return NextResponse.json({ error: auth.error }, { status: auth.statusCode || 401 });
  }

  try {
    const adminDb = getAdminDb();
    const snapshot = await adminDb.collection("users").get();
    const users = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        uid: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : data.createdAt,
      };
    });

    return NextResponse.json({ users });
  } catch (error: unknown) {
    const err = error instanceof Error ? error.message : "Failed to fetch users";
    console.error("[Admin API] Failed to fetch users:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/**
 * DELETE /api/admin/users
 * Privileged endpoint to delete a user account and profile.
 * Requires verified Firebase ID token belonging to an authorized admin.
 * Query param: ?uid=<target_uid>
 */
export async function DELETE(request: Request) {
  const auth = await verifyAdminAuth(request);
  if (!auth.authenticated) {
    return NextResponse.json({ error: auth.error }, { status: auth.statusCode || 401 });
  }

  const { searchParams } = new URL(request.url);
  const targetUid = searchParams.get("uid");

  if (!targetUid || !isValidId(targetUid)) {
    return NextResponse.json(
      { error: "Invalid or missing 'uid' parameter." },
      { status: 400 }
    );
  }

  // Prevent an admin from accidentally deleting their own active credentials via this endpoint
  if (targetUid === auth.uid) {
    return NextResponse.json(
      { error: "Self-deletion via admin API is prohibited for security." },
      { status: 400 }
    );
  }

  try {
    const adminDb = getAdminDb();
    const adminAuth = getAdminAuth();

    // 1. Delete user record in Firestore
    await adminDb.collection("users").doc(targetUid).delete();

    // 2. Delete user account in Firebase Auth (if exists)
    try {
      await adminAuth.deleteUser(targetUid);
    } catch (authErr: unknown) {
      console.warn(`[Admin API] Auth record for ${targetUid} not found or could not be deleted:`, authErr);
    }

    return NextResponse.json({
      success: true,
      message: `User ${targetUid} successfully deleted.`,
    });
  } catch (error: unknown) {
    const err = error instanceof Error ? error.message : "Failed to delete user";
    console.error("[Admin API] Failed to delete user:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
