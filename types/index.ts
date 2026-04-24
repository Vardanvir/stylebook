export type UserRole = "customer" | "salon" | "admin";

export interface User {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: UserRole;
  phone?: string;
  preferences: {
    favoriteStyles: string[];
    favoriteStylists: string[];
    lastBookedStylist?: string;
  };
  createdAt: Date;
}

export interface Salon {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  address: string;
  city: string;
  photos: string[];
  coverImage: string;
  phone: string;
  status: "pending" | "approved" | "rejected";
  workingHours: Record<string, { open: string; close: string; isOpen: boolean }>;
  rating: number;
  totalReviews: number;
  createdAt: Date;
}

export interface Stylist {
  id: string;
  salonId: string;
  name: string;
  bio: string;
  profileImage: string;
  portfolio: string[];
  specializations: string[];
  experienceYears: number;
  rating: number;
  totalReviews: number;
  isActive: boolean;
  workingDays: string[];
  workingHours: { start: string; end: string };
  slotDurationMins: number;
  tags: string[];
  skillScore: Record<string, number>;
}

export interface Booking {
  id: string;
  customerId: string;
  salonId: string;
  stylistId: string;
  date: string;
  timeSlot: string;
  status: "pending" | "accepted" | "rejected" | "completed" | "cancelled";
  serviceNote?: string;
  reviewId?: string;
  createdAt: Date;
}

export interface Review {
  id: string;
  bookingId: string;
  customerId: string;
  stylistId: string;
  salonId: string;
  rating: number;
  comment: string;
  photos?: string[];
  createdAt: Date;
}