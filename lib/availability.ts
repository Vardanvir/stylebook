import {
  timeToMinutes,
  minutesToTime,
  intervalsOverlap,
  isValidDateString,
  isValidTimeString,
} from "./validation";
import { Salon, Stylist, Service, Booking, BlockedSlot } from "@/types";

// =============================================================================
// TIMEZONE & DATE UTILITIES (India Standard Time: Asia/Kolkata, UTC+05:30)
// =============================================================================

export const APP_TIMEZONE = "Asia/Kolkata";

/**
 * Returns current date and time formatted in Indian Standard Time (IST).
 */
export function getNowIST(): { dateStr: string; timeStr: string; minutesNow: number } {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(now);
  const getPart = (type: string) => parts.find((p) => p.type === type)?.value || "";

  const dateStr = `${getPart("year")}-${getPart("month")}-${getPart("day")}`;
  const hours = getPart("hour");
  const minutes = getPart("minute");
  const timeStr = `${hours}:${minutes}`;
  const minutesNow = parseInt(hours, 10) * 60 + parseInt(minutes, 10);

  return { dateStr, timeStr, minutesNow };
}

/**
 * Returns lowercase 3-letter day key ("mon".."sun") for an ISO date string "YYYY-MM-DD"
 * computed in IST.
 */
export function getDayKeyIST(dateStr: string): "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun" {
  const [year, month, day] = dateStr.split("-").map(Number);
  // UTC noon representation to avoid boundary shifts
  const d = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const dayName = new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TIMEZONE,
    weekday: "short",
  })
    .format(d)
    .toLowerCase();

  const dayMap: Record<string, "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun"> = {
    mon: "mon",
    tue: "tue",
    wed: "wed",
    thu: "thu",
    fri: "fri",
    sat: "sat",
    sun: "sun",
  };

  return dayMap[dayName] || "mon";
}

// =============================================================================
// BUSY INTERVAL REPRESENTATION
// =============================================================================

export interface TimeInterval {
  startMinutes: number;
  endMinutes: number;
  reason?: string;
}

// =============================================================================
// AVAILABILITY CALCULATION INPUT & OUTPUT
// =============================================================================

export interface AvailabilityParams {
  salon: Pick<Salon, "status" | "workingHours">;
  stylist: Pick<Stylist, "id" | "isActive" | "workingDays" | "workingHours" | "slotDurationMins">;
  service: Pick<Service, "active" | "durationMinutes">;
  dateStr: string; // "YYYY-MM-DD"
  existingBookings: Array<
    Pick<Booking, "status"> & {
      startTime?: string;
      endTime?: string;
      timeSlot?: string;
      serviceDurationMinutes?: number;
    }
  >;
  blockedSlots: Array<
    Pick<BlockedSlot, "startTime" | "endTime"> & {
      stylistId?: string | null;
    }
  >;
  // Optional override for testing or custom buffer
  nowISTOverride?: { dateStr: string; timeStr: string; minutesNow: number };
  leadTimeMinutes?: number; // default: 15
  stepMinutesOverride?: number; // default: 30 or stylist.slotDurationMins
}

export interface AvailableSlot {
  startTime: string; // "HH:mm"
  endTime: string;   // "HH:mm"
  startMinutes: number;
  endMinutes: number;
}

export interface AvailabilityResult {
  date: string;
  isOperatingDay: boolean;
  operatingWindow?: { start: string; end: string };
  slots: AvailableSlot[];
  reasonsIfEmpty?: string[];
}

/**
 * Calculates genuine available booking slots according to Phase 4 rules.
 * 
 * Rules enforced:
 * 1. Salon must be approved.
 * 2. Stylist must be active.
 * 3. Service must be active.
 * 4. Day of week must be open for salon.
 * 5. Day of week must be a working day for stylist.
 * 6. Operating window is the intersection of salon hours and stylist hours.
 * 7. Candidate slots start at step intervals (default 30 mins, or stylist slot duration).
 * 8. Candidate slot duration must equal service.durationMinutes.
 * 9. Candidate slot must entirely finish on or before operating window closing time.
 * 10. Candidate slot must not overlap with any pending or accepted booking.
 * 11. Candidate slot must not overlap with salon-wide blocked slots (stylistId absent)
 *     OR stylist-specific blocked slots (stylistId matching).
 * 12. If date is today (IST), slot must start strictly after (nowIST + leadTimeMinutes).
 * 13. If date is in the past (IST), 0 slots are returned.
 */
export function calculateAvailableSlots(params: AvailabilityParams): AvailabilityResult {
  const {
    salon,
    stylist,
    service,
    dateStr,
    existingBookings,
    blockedSlots,
    nowISTOverride,
    leadTimeMinutes = 15,
    stepMinutesOverride,
  } = params;

  const reasons: string[] = [];

  if (!isValidDateString(dateStr)) {
    return { date: dateStr, isOperatingDay: false, slots: [], reasonsIfEmpty: ["Invalid date format"] };
  }

  // 1. Basic entity active checks
  if (salon.status !== "approved") {
    return { date: dateStr, isOperatingDay: false, slots: [], reasonsIfEmpty: ["Salon is not approved"] };
  }
  if (!stylist.isActive) {
    return { date: dateStr, isOperatingDay: false, slots: [], reasonsIfEmpty: ["Stylist is not active"] };
  }
  if (!service.active || service.durationMinutes <= 0) {
    return { date: dateStr, isOperatingDay: false, slots: [], reasonsIfEmpty: ["Service is not active or has invalid duration"] };
  }

  const nowIST = nowISTOverride || getNowIST();

  // 2. Date in the past check
  if (dateStr < nowIST.dateStr) {
    return { date: dateStr, isOperatingDay: false, slots: [], reasonsIfEmpty: ["Date is in the past"] };
  }

  // 3. Day of week checks
  const dayKey = getDayKeyIST(dateStr);

  const salonDayConfig = salon.workingHours?.[dayKey];
  if (!salonDayConfig || !salonDayConfig.isOpen) {
    return { date: dateStr, isOperatingDay: false, slots: [], reasonsIfEmpty: [`Salon is closed on ${dayKey.toUpperCase()}`] };
  }

  const stylistWorkingDays = stylist.workingDays?.map((d) => d.toLowerCase()) || [];
  if (!stylistWorkingDays.includes(dayKey)) {
    return { date: dateStr, isOperatingDay: false, slots: [], reasonsIfEmpty: [`Stylist does not work on ${dayKey.toUpperCase()}`] };
  }

  // 4. Operating window intersection
  const salonOpenMin = timeToMinutes(salonDayConfig.open);
  const salonCloseMin = timeToMinutes(salonDayConfig.close);

  if (!stylist.workingHours?.start || !stylist.workingHours?.end) {
    return { date: dateStr, isOperatingDay: false, slots: [], reasonsIfEmpty: ["Stylist working hours not configured"] };
  }

  const stylistStartMin = timeToMinutes(stylist.workingHours.start);
  const stylistEndMin = timeToMinutes(stylist.workingHours.end);

  const windowStartMin = Math.max(salonOpenMin, stylistStartMin);
  const windowEndMin = Math.min(salonCloseMin, stylistEndMin);

  if (windowStartMin >= windowEndMin) {
    return {
      date: dateStr,
      isOperatingDay: false,
      slots: [],
      reasonsIfEmpty: ["No overlapping operating hours between salon and stylist"],
    };
  }

  const operatingWindow = {
    start: minutesToTime(windowStartMin),
    end: minutesToTime(windowEndMin),
  };

  // 5. Gather busy intervals
  const busyIntervals: TimeInterval[] = [];

  // A. Existing active bookings (pending or accepted)
  for (const b of existingBookings) {
    if (b.status === "pending" || b.status === "accepted") {
      let bStart = -1;
      let bEnd = -1;

      if (b.startTime && isValidTimeString(b.startTime)) {
        bStart = timeToMinutes(b.startTime);
      } else if (b.timeSlot && isValidTimeString(b.timeSlot)) {
        bStart = timeToMinutes(b.timeSlot);
      }

      if (b.endTime && isValidTimeString(b.endTime)) {
        bEnd = timeToMinutes(b.endTime);
      } else if (bStart !== -1) {
        const dur = b.serviceDurationMinutes || stylist.slotDurationMins || 60;
        bEnd = bStart + dur;
      }

      if (bStart !== -1 && bEnd !== -1 && bEnd > bStart) {
        busyIntervals.push({
          startMinutes: bStart,
          endMinutes: bEnd,
          reason: `Booking (${b.status})`,
        });
      }
    }
  }

  // B. Blocked slots (salon-wide OR matching this stylist)
  for (const bs of blockedSlots) {
    // Constraint 5: Include if salon-wide (stylistId is absent/empty) OR matches this stylist
    const isSalonWide = !bs.stylistId || bs.stylistId.trim() === "";
    const isThisStylist = bs.stylistId === stylist.id;

    if (isSalonWide || isThisStylist) {
      if (isValidTimeString(bs.startTime) && isValidTimeString(bs.endTime)) {
        const bsStart = timeToMinutes(bs.startTime);
        const bsEnd = timeToMinutes(bs.endTime);
        if (bsEnd > bsStart) {
          busyIntervals.push({
            startMinutes: bsStart,
            endMinutes: bsEnd,
            reason: isSalonWide ? "Salon-wide blocked period" : "Stylist blocked period",
          });
        }
      }
    }
  }

  // 6. Generate candidate slots
  const step = stepMinutesOverride || stylist.slotDurationMins || 30;
  const serviceDuration = service.durationMinutes;
  const availableSlots: AvailableSlot[] = [];

  const isToday = dateStr === nowIST.dateStr;
  const earliestAllowedMinute = isToday ? nowIST.minutesNow + leadTimeMinutes : 0;

  for (let slotStart = windowStartMin; slotStart + serviceDuration <= windowEndMin; slotStart += step) {
    const slotEnd = slotStart + serviceDuration;

    // A. Check lead-time for same-day
    if (isToday && slotStart < earliestAllowedMinute) {
      continue;
    }

    // B. Check collision with any busy interval using half-open [start, end) semantics
    const hasCollision = busyIntervals.some((busy) =>
      intervalsOverlap(slotStart, slotEnd, busy.startMinutes, busy.endMinutes)
    );

    if (!hasCollision) {
      availableSlots.push({
        startTime: minutesToTime(slotStart),
        endTime: minutesToTime(slotEnd),
        startMinutes: slotStart,
        endMinutes: slotEnd,
      });
    }
  }

  if (availableSlots.length === 0) {
    reasons.push("All slots are either booked, blocked, or outside operating hours");
  }

  return {
    date: dateStr,
    isOperatingDay: true,
    operatingWindow,
    slots: availableSlots,
    reasonsIfEmpty: reasons.length > 0 ? reasons : undefined,
  };
}
