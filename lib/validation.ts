
export const ALLOWED_REGISTRATION_ROLES: ("customer" | "salon")[] = ["customer", "salon"];
export const ALLOWED_BOOKING_STATUSES = ["pending", "accepted", "rejected", "completed", "cancelled", "no_show"] as const;
export const ALLOWED_SALON_STATUSES = ["pending", "approved", "rejected"] as const;

export type AllowedBookingStatus = typeof ALLOWED_BOOKING_STATUSES[number];
export type AllowedSalonStatus = typeof ALLOWED_SALON_STATUSES[number];

/**
 * Validates registration roles.
 * CRITICAL: "admin" is NEVER a valid registration role from client requests.
 */
export function isValidRegistrationRole(role: string): role is "customer" | "salon" {
  return ALLOWED_REGISTRATION_ROLES.includes(role as "customer" | "salon");
}

export function isValidBookingStatus(status: string): status is AllowedBookingStatus {
  return ALLOWED_BOOKING_STATUSES.includes(status as AllowedBookingStatus);
}

export function isValidSalonStatus(status: string): status is AllowedSalonStatus {
  return ALLOWED_SALON_STATUSES.includes(status as AllowedSalonStatus);
}

/**
 * Sanitizes input strings by trimming whitespace and enforcing max length.
 */
export function sanitizeString(input: unknown, maxLength = 500): string {
  if (typeof input !== "string") return "";
  return input.trim().slice(0, maxLength);
}

/**
 * Validates that an ID is a non-empty alphanumeric or standard UUID/Firestore ID.
 */
export function isValidId(id: unknown): id is string {
  if (typeof id !== "string") return false;
  const trimmed = id.trim();
  return trimmed.length > 0 && trimmed.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(trimmed);
}

/**
 * Validates that a price is a positive number.
 */
export function isValidPrice(price: unknown): price is number {
  return typeof price === "number" && isFinite(price) && price > 0;
}

/**
 * Validates that a duration in minutes is a positive integer.
 */
export function isValidDuration(minutes: unknown): minutes is number {
  return typeof minutes === "number" && Number.isInteger(minutes) && minutes > 0;
}

/**
 * Validates date string in "YYYY-MM-DD" format.
 */
export function isValidDateString(date: unknown): date is string {
  if (typeof date !== "string") return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const [year, month, day] = date.split("-").map(Number);
  const d = new Date(year, month - 1, day);
  return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day;
}

/**
 * Validates 24-hour time string in "HH:mm" format (00:00 to 23:59).
 */
export function isValidTimeString(time: unknown): time is string {
  if (typeof time !== "string") return false;
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return false;
  return true;
}

/**
 * Converts "HH:mm" time string to total minutes from midnight.
 */
export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

/**
 * Converts total minutes from midnight back to "HH:mm" format.
 */
export function minutesToTime(minutes: number): string {
  const normalized = Math.max(0, Math.min(1439, Math.floor(minutes)));
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
}

/**
 * Checks if two half-open intervals [s1, e1) and [s2, e2) overlap.
 * 
 * Consistent Phase 4 Rule:
 * 10:00–11:00 and 11:00–12:00 do NOT overlap.
 * 10:00–11:00 and 10:30–11:30 DO overlap.
 */
export function intervalsOverlap(s1: number, e1: number, s2: number, e2: number): boolean {
  return Math.max(s1, s2) < Math.min(e1, e2);
}

/**
 * Validates booking status transitions according to the Phase 4 State Machine.
 * 
 * Rules:
 * - Customer: Can only cancel their own pending or accepted booking.
 * - Salon Owner:
 *     pending -> accepted | rejected | cancelled
 *     accepted -> completed | cancelled | no_show
 * - Admin: Allowed all valid non-terminal transitions (passes through state machine).
 * - Terminal states (completed, rejected, cancelled, no_show) cannot be transitioned.
 */
export function isValidStatusTransition(
  currentStatus: AllowedBookingStatus,
  nextStatus: AllowedBookingStatus,
  role: "customer" | "salon" | "admin"
): boolean {
  if (currentStatus === nextStatus) return false;

  const validTransitions: Record<AllowedBookingStatus, AllowedBookingStatus[]> = {
    pending: ["accepted", "rejected", "cancelled"],
    accepted: ["completed", "cancelled", "no_show"],
    completed: [],
    rejected: [],
    cancelled: [],
    no_show: [],
  };

  const allowedNext = validTransitions[currentStatus] || [];
  if (!allowedNext.includes(nextStatus)) {
    return false;
  }

  // Customer role restrictions: can ONLY cancel
  if (role === "customer") {
    return nextStatus === "cancelled";
  }

  // Salon owner restrictions
  if (role === "salon") {
    return allowedNext.includes(nextStatus);
  }

  // Admin role: follows legal state machine transitions
  if (role === "admin") {
    return allowedNext.includes(nextStatus);
  }

  return false;
}
