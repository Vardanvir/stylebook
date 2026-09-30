import "server-only";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { DecodedIdToken } from "firebase-admin/auth";

export interface AdminAuthResult {
  authenticated: boolean;
  uid?: string;
  email?: string;
  decodedToken?: DecodedIdToken;
  error?: string;
  statusCode?: number;
}

/**
 * Strict server-side authentication and authorization for admin endpoints.
 * 
 * Process:
 * 1. Extracts the Bearer token from the Authorization header.
 * 2. Cryptographically verifies the ID token using Firebase Admin SDK.
 * 3. Extracts the authenticated UID from the verified token payload.
 * 4. Checks the server-side `admins` collection in Firestore to verify admin status.
 * 5. Rejects any unauthenticated (401) or unauthorized (403) request.
 * 
 * NEVER trusts client-side roles, localStorage, Zustand state, or URL parameters.
 */
export async function verifyAdminAuth(request: Request): Promise<AdminAuthResult> {
  const authHeader = request.headers.get("authorization") || request.headers.get("Authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return {
      authenticated: false,
      error: "Authentication required: Missing or malformed Bearer token in Authorization header.",
      statusCode: 401,
    };
  }

  const token = authHeader.substring(7).trim();
  if (!token) {
    return {
      authenticated: false,
      error: "Authentication required: Empty Bearer token.",
      statusCode: 401,
    };
  }

  try {
    const adminAuth = getAdminAuth();
    const decodedToken = await adminAuth.verifyIdToken(token);
    const uid = decodedToken.uid;

    if (!uid) {
      return {
        authenticated: false,
        error: "Unauthorized: Token did not contain a valid user identity.",
        statusCode: 401,
      };
    }

    // Step 5: Verify that UID is authorized as an ADMIN in Firestore
    const adminDb = getAdminDb();
    const adminDoc = await adminDb.collection("admins").doc(uid).get();

    if (!adminDoc.exists) {
      return {
        authenticated: false,
        error: "Forbidden: Caller is authenticated but is not an authorized administrator.",
        statusCode: 403,
      };
    }

    return {
      authenticated: true,
      uid,
      email: decodedToken.email,
      decodedToken,
    };
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : "Token verification failed";
    console.error("[Security Alert] Admin authorization failure:", errMessage);

    // Differentiate missing server config from invalid client tokens
    if (errMessage.includes("Firebase Admin credentials are not configured")) {
      return {
        authenticated: false,
        error: "Server configuration error: Firebase Admin credentials not configured.",
        statusCode: 503,
      };
    }

    return {
      authenticated: false,
      error: `Unauthorized: ${errMessage}`,
      statusCode: 401,
    };
  }
}

export interface UserAuthResult {
  authenticated: boolean;
  uid?: string;
  email?: string;
  role?: "customer" | "salon" | "admin";
  decodedToken?: DecodedIdToken;
  error?: string;
  statusCode?: number;
}

/**
 * Strict server-side authentication for customer and salon endpoints.
 * Cryptographically verifies Firebase ID token and looks up user role in Firestore.
 */
export async function verifyUserAuth(request: Request): Promise<UserAuthResult> {
  const authHeader = request.headers.get("authorization") || request.headers.get("Authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return {
      authenticated: false,
      error: "Authentication required: Missing or malformed Bearer token in Authorization header.",
      statusCode: 401,
    };
  }

  const token = authHeader.substring(7).trim();
  if (!token) {
    return {
      authenticated: false,
      error: "Authentication required: Empty Bearer token.",
      statusCode: 401,
    };
  }

  try {
    const adminAuth = getAdminAuth();
    const decodedToken = await adminAuth.verifyIdToken(token);
    const uid = decodedToken.uid;

    if (!uid) {
      return {
        authenticated: false,
        error: "Unauthorized: Token did not contain a valid user identity.",
        statusCode: 401,
      };
    }

    const adminDb = getAdminDb();
    
    // Check if user is an admin first
    const adminDoc = await adminDb.collection("admins").doc(uid).get();
    if (adminDoc.exists) {
      return {
        authenticated: true,
        uid,
        email: decodedToken.email,
        role: "admin",
        decodedToken,
      };
    }

    // Lookup role in users collection
    const userDoc = await adminDb.collection("users").doc(uid).get();
    if (!userDoc.exists) {
      return {
        authenticated: false,
        error: "User record not found in system.",
        statusCode: 404,
      };
    }

    const userData = userDoc.data();
    const role = (userData?.role as "customer" | "salon") || "customer";

    return {
      authenticated: true,
      uid,
      email: decodedToken.email,
      role,
      decodedToken,
    };
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : "Token verification failed";
    console.error("[Security Alert] User authentication failure:", errMessage);

    if (errMessage.includes("Firebase Admin credentials are not configured")) {
      return {
        authenticated: false,
        error: "Server configuration error: Firebase Admin credentials not configured.",
        statusCode: 503,
      };
    }

    return {
      authenticated: false,
      error: `Unauthorized: ${errMessage}`,
      statusCode: 401,
    };
  }
}
