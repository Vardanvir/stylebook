import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";
import { storage } from "./config";

export const uploadImage = async (
  file: File,
  path: string
): Promise<string> => {
  const storageRef = ref(storage, path);
  const snapshot = await uploadBytes(storageRef, file);
  const downloadURL = await getDownloadURL(snapshot.ref);
  return downloadURL;
};

export const uploadStylistPhoto = async (
  file: File,
  stylistId: string
): Promise<string> => {
  return await uploadImage(file, `stylists/${stylistId}/profile`);
};

export const uploadPortfolioImage = async (
  file: File,
  stylistId: string,
  index: number
): Promise<string> => {
  return await uploadImage(file, `stylists/${stylistId}/portfolio/${index}`);
};

export const uploadSalonImage = async (
  file: File,
  salonId: string,
  index: number
): Promise<string> => {
  return await uploadImage(file, `salons/${salonId}/images/${index}`);
};

export const deleteImage = async (url: string): Promise<void> => {
  const storageRef = ref(storage, url);
  await deleteObject(storageRef);
};