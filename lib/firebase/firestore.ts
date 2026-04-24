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
  DocumentData,
} from "firebase/firestore";
import { db } from "./config";

// SALONS
export const getSalons = async () => {
  const q = query(collection(db, "salons"), where("status", "==", "approved"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

export const getSalonById = async (id: string) => {
  const docRef = doc(db, "salons", id);
  const snapshot = await getDoc(docRef);
  return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null;
};

export const createSalon = async (data: DocumentData) => {
  return await addDoc(collection(db, "salons"), {
    ...data,
    status: "pending",
    rating: 0,
    totalReviews: 0,
    createdAt: serverTimestamp(),
  });
};

export const updateSalon = async (id: string, data: DocumentData) => {
  await updateDoc(doc(db, "salons", id), data);
};

// STYLISTS
export const getStylistsBySalon = async (salonId: string) => {
  const q = query(
    collection(db, "stylists"),
    where("salonId", "==", salonId),
    where("isActive", "==", true)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

export const getStylistById = async (id: string) => {
  const docRef = doc(db, "stylists", id);
  const snapshot = await getDoc(docRef);
  return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null;
};

export const createStylist = async (data: DocumentData) => {
  return await addDoc(collection(db, "stylists"), {
    ...data,
    rating: 0,
    totalReviews: 0,
    isActive: true,
    createdAt: serverTimestamp(),
  });
};

export const updateStylist = async (id: string, data: DocumentData) => {
  await updateDoc(doc(db, "stylists", id), data);
};

export const deleteStylist = async (id: string) => {
  await deleteDoc(doc(db, "stylists", id));
};

// BOOKINGS
export const createBooking = async (data: DocumentData) => {
  return await addDoc(collection(db, "bookings"), {
    ...data,
    status: "pending",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

export const getBookingsByCustomer = async (customerId: string) => {
  const q = query(
    collection(db, "bookings"),
    where("customerId", "==", customerId),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

export const getBookingsBySalon = async (salonId: string) => {
  const q = query(
    collection(db, "bookings"),
    where("salonId", "==", salonId),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

export const updateBookingStatus = async (id: string, status: string) => {
  await updateDoc(doc(db, "bookings", id), {
    status,
    updatedAt: serverTimestamp(),
  });
};

// REVIEWS
export const createReview = async (data: DocumentData) => {
  return await addDoc(collection(db, "reviews"), {
    ...data,
    createdAt: serverTimestamp(),
  });
};

export const getReviewsByStylist = async (stylistId: string) => {
  const q = query(
    collection(db, "reviews"),
    where("stylistId", "==", stylistId),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

export const getUserById = async (uid: string) => {
  const docRef = doc(db, "users", uid);
  const snapshot = await getDoc(docRef);
  return snapshot.exists() ? { uid: snapshot.id, ...snapshot.data() } : null;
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