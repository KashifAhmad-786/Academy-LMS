export const DEFAULT_TIMEZONE = process.env.APP_TIMEZONE || "Asia/Karachi";

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export function getDayName(dayOfWeek: number): string {
  return DAY_NAMES[dayOfWeek] ?? "Unknown";
}

export interface ZonedNowParts {
  date: string; // YYYY-MM-DD
  dayOfWeek: number; // 0 = Sunday .. 6 = Saturday
  time: string; // HH:MM
  minutesSinceMidnight: number;
}

/**
 * Computes date, dayOfWeek (0..6), and HH:MM in the specified IANA timezone.
 */
export function getZonedParts(
  instant: Date = new Date(),
  timeZone: string = DEFAULT_TIMEZONE,
): ZonedNowParts {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(instant);
  const map: Record<string, string> = {};
  for (const part of parts) {
    map[part.type] = part.value;
  }

  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  // Some ICU builds emit "24" for midnight when hour12: false
  const hour = map.hour === "24" ? "00" : map.hour;
  const minute = map.minute;
  const date = `${map.year}-${map.month}-${map.day}`;
  const dayOfWeek = weekdayMap[map.weekday] ?? 0;

  return {
    date,
    dayOfWeek,
    time: `${hour}:${minute}`,
    minutesSinceMidnight: Number(hour) * 60 + Number(minute),
  };
}

/**
 * Returns the target date, weekday, and HH:MM for `offsetMinutes` ahead of `instant`
 * in the given timezone (default: 10 minutes ahead in Asia/Karachi).
 */
export function getUpcomingClassTarget(
  instant: Date = new Date(),
  offsetMinutes = 10,
  timeZone: string = DEFAULT_TIMEZONE,
): ZonedNowParts {
  const target = new Date(instant.getTime() + offsetMinutes * 60_000);
  return getZonedParts(target, timeZone);
}

/**
 * Normalizes Postgres `time` strings like "16:00:00" to "16:00".
 */
export function normalizeTimeHHMM(value: string): string {
  return value.slice(0, 5);
}

export function buildAbsenceDedupeKey(attendanceId: string): string {
  return `absence:${attendanceId}`;
}

export function buildReminderDedupeKey(
  timetableId: string,
  dateYYYYMMDD: string,
): string {
  return `reminder:${timetableId}:${dateYYYYMMDD}`;
}
