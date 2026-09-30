// =============================================================================
// STYLEBOOK — DOMAIN TYPES
// Phase 3: Data Architecture & Schema
//
// All Firestore collection schemas are defined here as the single source of
// truth. New fields on existing interfaces are OPTIONAL to maintain backward
// compatibility with existing Firestore documents.
// =============================================================================

// ---------------------------------------------------------------------------
// ENUMS & UNION TYPES
// ---------------------------------------------------------------------------

export type UserRole = "customer" | "salon" | "admin";

export type SalonStatus = "pending" | "approved" | "rejected";

export type BookingStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "completed"
  | "cancelled"
  | "no_show";

// ---------------------------------------------------------------------------
// USERS  —  users/{userId}
// ---------------------------------------------------------------------------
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
  updatedAt?: Date;
}

// ---------------------------------------------------------------------------
// SALONS  —  salons/{salonId}
// ---------------------------------------------------------------------------
export interface Salon {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  address: string;
  city: string;
  phone: string;
  email?: string;
  photos: string[];
  coverImage: string;
  media?: MediaItem[];
  location?: {
    latitude: number;
    longitude: number;
  };
  status: SalonStatus;
  workingHours: Record<string, { open: string; close: string; isOpen: boolean }>;
  rating: number;
  totalReviews: number;
  createdAt: Date;
  updatedAt?: Date;
  // Admin audit fields (server-side only)
  statusUpdatedAt?: Date;
  statusUpdatedBy?: string;
}

export interface MediaItem {
  url: string;
  type: "image" | "video";
  caption: string;
  uploadedAt: string;
}

// ---------------------------------------------------------------------------
// STYLISTS  —  stylists/{stylistId}
// ---------------------------------------------------------------------------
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
  createdAt: Date;
  updatedAt?: Date;
}

// ---------------------------------------------------------------------------
// SERVICES  —  services/{serviceId}
// ---------------------------------------------------------------------------
export interface Service {
  id: string;
  salonId: string;
  name: string;
  description?: string;
  category?: string;
  price: number;
  durationMinutes: number;
  active: boolean;
  createdAt: Date;
  updatedAt?: Date;
}

// ---------------------------------------------------------------------------
// BOOKINGS  —  bookings/{bookingId}
//
// Existing bookings may lack service-related fields. New bookings must include
// serviceId and snapshot fields. The CreateBookingInput type (in firestore.ts)
// enforces this for new bookings.
// ---------------------------------------------------------------------------
export interface Booking {
  id: string;
  // Ownership / relationship IDs
  customerId: string;
  salonId: string;
  stylistId: string;
  serviceId?: string;

  // Snapshot fields — preserve what the customer actually booked
  customerNameSnapshot?: string;
  salonNameSnapshot?: string;
  stylistNameSnapshot?: string;
  serviceNameSnapshot?: string;
  servicePrice?: number;
  serviceDurationMinutes?: number;

  // Legacy snapshot fields (pre-Phase 3 bookings)
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  stylistName?: string;

  // Scheduling
  date: string;
  timeSlot: string;
  startTime?: string;
  endTime?: string;

  // Status
  status: BookingStatus;

  // Notes
  serviceNote?: string;
  notes?: string;

  // Review link
  reviewId?: string;

  // Timestamps
  createdAt: Date;
  updatedAt?: Date;
}

// ---------------------------------------------------------------------------
// REVIEWS  —  reviews/{reviewId}
// ---------------------------------------------------------------------------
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
  updatedAt?: Date;
}

// ---------------------------------------------------------------------------
// FAVORITES  —  favorites/{favoriteId}
// ---------------------------------------------------------------------------
export interface Favorite {
  id: string;
  userId: string;
  salonId: string;
  stylistId?: string; // Future: favorite stylist support
  createdAt: Date;
}

// ---------------------------------------------------------------------------
// NOTIFICATIONS  —  notifications/{notificationId}
// ---------------------------------------------------------------------------
export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  data?: Record<string, unknown>;
  createdAt: Date;
}

// ---------------------------------------------------------------------------
// BLOCKED SLOTS  —  blocked_slots/{blockedSlotId}
// ---------------------------------------------------------------------------
export interface BlockedSlot {
  id: string;
  salonId: string;
  stylistId?: string;
  date: string;
  startTime: string;
  endTime: string;
  reason?: string;
  createdAt: Date;
  updatedAt?: Date;
}