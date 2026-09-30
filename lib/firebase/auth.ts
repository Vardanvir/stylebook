import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  User,
} from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "./config";
import { UserRole } from "@/types";

import { isValidRegistrationRole } from "@/lib/validation";

const googleProvider = new GoogleAuthProvider();

export const registerWithEmail = async (
  email: string,
  password: string,
  displayName: string,
  role: "customer" | "salon"
) => {
  if (!isValidRegistrationRole(role)) {
    throw new Error("Invalid registration role. Admin registration is prohibited.");
  }
  const result = await createUserWithEmailAndPassword(auth, email, password);
  await setDoc(doc(db, "users", result.user.uid), {
    uid: result.user.uid,
    email,
    displayName,
    role,
    photoURL: "",
    phone: "",
    preferences: {
      favoriteStyles: [],
      favoriteStylists: [],
    },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return result.user;
};

export const loginWithEmail = async (email: string, password: string) => {
  const result = await signInWithEmailAndPassword(auth, email, password);
  return result.user;
};

export const loginWithGoogle = async (role: "customer" | "salon") => {
  const result = await signInWithPopup(auth, googleProvider);
  const userDoc = await getDoc(doc(db, "users", result.user.uid));
  if (!userDoc.exists()) {
    await setDoc(doc(db, "users", result.user.uid), {
      uid: result.user.uid,
      email: result.user.email,
      displayName: result.user.displayName,
      role,
      photoURL: result.user.photoURL,
      phone: "",
      preferences: {
        favoriteStyles: [],
        favoriteStylists: [],
      },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  return result.user;
};

export const logout = async () => {
  await signOut(auth);
};

export const onAuthChange = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(auth, callback);
};

export const getUserRole = async (uid: string): Promise<UserRole | null> => {
  const userDoc = await getDoc(doc(db, "users", uid));
  if (userDoc.exists()) {
    return userDoc.data().role as UserRole;
  }
  return null;
};