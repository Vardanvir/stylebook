import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  DocumentReference,
} from "firebase/firestore";
import { db } from "./config";
import { Salon, Stylist, Booking, Review, User, Service, Favorite } from "@/types";

// =============================================================================
// HELPER TYPE
// =============================================================================
type WithId<T> = T & { id: string };

// =============================================================================
// SALONS
// =============================================================================

export const getSalons = async (): Promise<WithId<Salon>[]> => {
  const q = query(collection(db, "salons"), where("status", "==", "approved"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as WithId<Salon>));
};

export const getSalonById = async (id: string): Promise<WithId<Salon> | null> => {
  const docRef = doc(db, "salons", id);
  const snapshot = await getDoc(docRef);
  return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } as WithId<Salon> : null;
};

export const createSalon = async (data: Omit<Salon, "id" | "status" | "rating" | "totalReviews" | "createdAt" | "updatedAt">): Promise<DocumentReference> => {
  return await addDoc(collection(db, "salons"), {
    ...data,
    status: "pending",
    rating: 0,
    totalReviews: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

export const updateSalon = async (id: string, data: Partial<Pick<Salon, "name" | "description" | "address" | "city" | "phone" | "email" | "photos" | "coverImage" | "media" | "location" | "workingHours">>): Promise<void> => {
  await updateDoc(doc(db, "salons", id), {
    ...data,
    updatedAt: serverTimestamp(),
  });
};

// =============================================================================
// STYLISTS
// =============================================================================

export const getStylistsBySalon = async (salonId: string): Promise<WithId<Stylist>[]> => {
  const q = query(
    collection(db, "stylists"),
    where("salonId", "==", salonId),
    where("isActive", "==", true)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as WithId<Stylist>));
};

/** Returns ALL stylists for a salon, including inactive ones (for management views). */
export const getAllStylistsBySalon = async (salonId: string): Promise<WithId<Stylist>[]> => {
  const q = query(
    collection(db, "stylists"),
    where("salonId", "==", salonId)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as WithId<Stylist>));
};

export const getStylistById = async (id: string): Promise<WithId<Stylist> | null> => {
  const docRef = doc(db, "stylists", id);
  const snapshot = await getDoc(docRef);
  return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } as WithId<Stylist> : null;
};

export const createStylist = async (data: Omit<Stylist, "id" | "rating" | "totalReviews" | "isActive" | "createdAt" | "updatedAt">): Promise<DocumentReference> => {
  return await addDoc(collection(db, "stylists"), {
    ...data,
    rating: 0,
    totalReviews: 0,
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

export const updateStylist = async (id: string, data: Partial<Pick<Stylist, "name" | "bio" | "profileImage" | "portfolio" | "specializations" | "experienceYears" | "workingDays" | "workingHours" | "slotDurationMins" | "tags" | "skillScore">>): Promise<void> => {
  await updateDoc(doc(db, "stylists", id), {
    ...data,
    updatedAt: serverTimestamp(),
  });
};

/**
 * Soft-deletes a stylist by setting isActive to false.
 * Historical bookings and reviews referencing this stylist remain valid.
 */
export const deactivateStylist = async (id: string): Promise<void> => {
  await updateDoc(doc(db, "stylists", id), {
    isActive: false,
    updatedAt: serverTimestamp(),
  });
};

/**
 * @deprecated Use deactivateStylist() instead. Hard deletion breaks referential
 * integrity for historical bookings and reviews.
 */
export const deleteStylist = async (id: string): Promise<void> => {
  await deactivateStylist(id);
};

// =============================================================================
// SERVICES
// =============================================================================

export const getServicesBySalon = async (salonId: string): Promise<WithId<Service>[]> => {
  const q = query(
    collection(db, "services"),
    where("salonId", "==", salonId),
    where("active", "==", true)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as WithId<Service>));
};

export const getAllServicesBySalon = async (salonId: string): Promise<WithId<Service>[]> => {
  const q = query(
    collection(db, "services"),
    where("salonId", "==", salonId)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as WithId<Service>));
};

export const getServiceById = async (id: string): Promise<WithId<Service> | null> => {
  const docRef = doc(db, "services", id);
  const snapshot = await getDoc(docRef);
  return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } as WithId<Service> : null;
};

export const createService = async (data: Omit<Service, "id" | "active" | "createdAt" | "updatedAt">): Promise<DocumentReference> => {
  return await addDoc(collection(db, "services"), {
    ...data,
    active: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

export const updateService = async (id: string, data: Partial<Pick<Service, "name" | "description" | "category" | "price" | "durationMinutes" | "active">>): Promise<void> => {
  await updateDoc(doc(db, "services", id), {
    ...data,
    updatedAt: serverTimestamp(),
  });
};

// =============================================================================
// BOOKINGS
// =============================================================================

/**
 * Input type for creating a new booking via the server-side API.
 * Phase 4: Direct client Firestore writes are forbidden.
 */
export interface CreateBookingApiInput {
  salonId: string;
  stylistId: string;
  serviceId: string;
  date: string;
  startTime: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  serviceNote?: string;
}

/**
 * Creates a booking via the authoritative server route /api/bookings.
 * Enforces atomic race-condition locks, double-booking prevention, and snapshots.
 */
export const createBookingViaApi = async (
  token: string,
  data: CreateBookingApiInput
): Promise<{ success: boolean; bookingId: string; booking: Booking }> => {
  const res = await fetch("/api/bookings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  const result = await res.json();
  if (!res.ok) {
    throw new Error(result.error || "Failed to create booking");
  }
  return result;
};

/**
 * Updates booking status via the authoritative server route /api/bookings/[id]/status.
 * Enforces server-side state machine and releases calendar locks atomically.
 */
export const updateBookingStatusViaApi = async (
  token: string,
  bookingId: string,
  status: string
): Promise<{ success: boolean; data: { bookingId: string; previousStatus: string; newStatus: string } }> => {
  const res = await fetch(`/api/bookings/${bookingId}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ status }),
  });

  const result = await res.json();
  if (!res.ok) {
    throw new Error(result.error || "Failed to update booking status");
  }
  return result;
};

export const getBookingsByCustomer = async (customerId: string): Promise<WithId<Booking>[]> => {
  const q = query(
    collection(db, "bookings"),
    where("customerId", "==", customerId),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as WithId<Booking>));
};

export const getBookingsBySalon = async (salonId: string): Promise<WithId<Booking>[]> => {
  const q = query(
    collection(db, "bookings"),
    where("salonId", "==", salonId),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as WithId<Booking>));
};

export const getBookingsByStylist = async (stylistId: string): Promise<WithId<Booking>[]> => {
  const q = query(
    collection(db, "bookings"),
    where("stylistId", "==", stylistId),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as WithId<Booking>));
};


/**
 * Sets the reviewId on a booking after a review is created.
 * Only the reviewId and updatedAt fields are modified.
 */
export const setBookingReviewId = async (id: string, reviewId: string): Promise<void> => {
  await updateDoc(doc(db, "bookings", id), {
    reviewId,
    updatedAt: serverTimestamp(),
  });
};

export const getBookedSlots = async (stylistId: string, date: string): Promise<string[]> => {
  const q = query(
    collection(db, "bookings"),
    where("stylistId", "==", stylistId),
    where("date", "==", date),
    where("status", "in", ["pending", "accepted"])
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => doc.data().timeSlot);
};

// =============================================================================
// REVIEWS
// =============================================================================

export const createReview = async (data: Omit<Review, "id" | "createdAt" | "updatedAt">): Promise<DocumentReference> => {
  return await addDoc(collection(db, "reviews"), {
    ...data,
    createdAt: serverTimestamp(),
  });
};

export const getReviewsByStylist = async (stylistId: string): Promise<WithId<Review>[]> => {
  const q = query(
    collection(db, "reviews"),
    where("stylistId", "==", stylistId),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as WithId<Review>));
};

export const getReviewsBySalon = async (salonId: string): Promise<WithId<Review>[]> => {
  const q = query(
    collection(db, "reviews"),
    where("salonId", "==", salonId),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as WithId<Review>));
};

// =============================================================================
// USERS
// =============================================================================

export const getUserById = async (uid: string): Promise<(User & { uid: string }) | null> => {
  const docRef = doc(db, "users", uid);
  const snapshot = await getDoc(docRef);
  return snapshot.exists() ? { uid: snapshot.id, ...snapshot.data() } as User & { uid: string } : null;
};

// =============================================================================
// FAVORITES
// =============================================================================

export const addFavorite = async (userId: string, salonId: string): Promise<DocumentReference> => {
  return await addDoc(collection(db, "favorites"), {
    userId,
    salonId,
    createdAt: serverTimestamp(),
  });
};

export const removeFavorite = async (favoriteId: string): Promise<void> => {
  await deleteDoc(doc(db, "favorites", favoriteId));
};

export const getFavoritesByUser = async (userId: string): Promise<WithId<Favorite>[]> => {
  const q = query(
    collection(db, "favorites"),
    where("userId", "==", userId),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as WithId<Favorite>));
};