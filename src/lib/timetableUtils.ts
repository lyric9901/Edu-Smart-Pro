export const NO_CLASS_SUBJECT_MARKER = "__NO_CLASS__";

export interface DBTimeSlot {
  id: string;
  day: string;
  subject: string;
  startTime: string;
  endTime: string;
  room?: string;
  teacher?: string;
  notes?: string;
  noClass?: boolean;
  noClassMessage?: string;
}

/**
 * Normalize a Supabase timetable_slots row (or legacy slot object) into DBTimeSlot,
 * preserving backwards compatibility with rows lacking noClass / noClassMessage.
 */
export function mapTimetableRow(ts: any): DBTimeSlot {
  const day = normalizeDay(ts?.day);
  const isNoClass =
    Boolean(ts?.noClass) ||
    Boolean(ts?.no_class) ||
    ts?.subject === NO_CLASS_SUBJECT_MARKER;

  if (isNoClass) {
    return {
      id: String(ts?.id || `noclass_${day}`),
      day,
      subject: "",
      startTime: "",
      endTime: "",
      room: "",
      teacher: "",
      noClass: true,
      noClassMessage: String(
        ts?.noClassMessage ?? ts?.no_class_message ?? ts?.room ?? ""
      ),
    };
  }

  return {
    id: String(ts?.id || ""),
    day,
    subject: String(ts?.subject ?? ""),
    startTime: String(ts?.startTime ?? ts?.start_time ?? ""),
    endTime: String(ts?.endTime ?? ts?.end_time ?? ""),
    room: String(ts?.room ?? ""),
    teacher: String(ts?.teacher ?? ""),
    notes: String(ts?.notes ?? ""),
    noClass: false,
    noClassMessage: "",
  };
}

export const WEEKDAYS_AND_SATURDAY = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export const DAYS_OF_WEEK = [
  ...WEEKDAYS_AND_SATURDAY,
  "Sunday",
] as const;

export type DayName = (typeof DAYS_OF_WEEK)[number];

export interface DaySchedule {
  day: DayName;
  classes: DBTimeSlot[];
  isNoClass: boolean;
  noClassMessage: string;
}

const DAY_ALIASES: Record<string, DayName> = {
  mon: "Monday",
  monday: "Monday",
  tue: "Tuesday",
  tues: "Tuesday",
  tuesday: "Tuesday",
  wed: "Wednesday",
  wednesday: "Wednesday",
  thu: "Thursday",
  thur: "Thursday",
  thurs: "Thursday",
  thursday: "Thursday",
  fri: "Friday",
  friday: "Friday",
  sat: "Saturday",
  saturday: "Saturday",
  sun: "Sunday",
  sunday: "Sunday",
};

/**
 * Normalize raw day labels (including legacy abbreviations or lowercase strings) to canonical DayName.
 */
export function normalizeDay(rawDay?: string): DayName {
  const key = (rawDay || "").trim().toLowerCase();
  return DAY_ALIASES[key] || "Monday";
}

/**
 * Format 24-hour "HH:MM" (or "HH:MM:SS") strings into readable 12-hour "h:mm AM/PM" labels.
 * Returns legacy pre-formatted strings untouched and handles missing values gracefully.
 */
export function formatTimeSlot(time?: string, fallback = "Not Set"): string {
  const trimmed = (time || "").trim();
  if (!trimmed) return fallback;
  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return trimmed;

  const hour = Number.parseInt(match[1], 10);
  const minuteNum = Number.parseInt(match[2], 10);
  if (
    Number.isNaN(hour) ||
    Number.isNaN(minuteNum) ||
    hour < 0 ||
    hour > 23 ||
    minuteNum < 0 ||
    minuteNum > 59
  ) {
    return trimmed;
  }

  const ampm = hour >= 12 ? "PM" : "AM";
  const formattedHour = hour % 12 || 12;
  return `${formattedHour}:${match[2]} ${ampm}`;
}

function parseTimeToMinutes(time?: string): number {
  const trimmed = (time || "").trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return Number.MAX_SAFE_INTEGER;
  const hour = Number.parseInt(match[1], 10);
  const minute = Number.parseInt(match[2], 10);
  if (
    Number.isNaN(hour) ||
    Number.isNaN(minute) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return Number.MAX_SAFE_INTEGER;
  }
  return hour * 60 + minute;
}

/**
 * Validate that both times are parseable and startTime precedes endTime.
 */
export function isValidTimeRange(startTime?: string, endTime?: string): boolean {
  const startMinutes = parseTimeToMinutes(startTime);
  const endMinutes = parseTimeToMinutes(endTime);
  if (
    startMinutes === Number.MAX_SAFE_INTEGER ||
    endMinutes === Number.MAX_SAFE_INTEGER
  ) {
    return false;
  }
  return startMinutes < endMinutes;
}

/**
 * Group flat timetable slots into a structured 7-day map, separating regular classes from No Class markers.
 */
export function groupTimetableByDay(
  rawSlots?: DBTimeSlot[]
): Record<DayName, DaySchedule> {
  const grouped = {} as Record<DayName, DaySchedule>;
  for (const day of DAYS_OF_WEEK) {
    grouped[day] = {
      day,
      classes: [],
      isNoClass: false,
      noClassMessage: "",
    };
  }

  if (!Array.isArray(rawSlots)) return grouped;

  for (const slot of rawSlots) {
    const day = normalizeDay(slot?.day);
    const target = grouped[day];
    const isNoClass =
      Boolean(slot?.noClass) || slot?.subject === NO_CLASS_SUBJECT_MARKER;

    if (isNoClass) {
      target.isNoClass = true;
      const msg = String(slot?.noClassMessage ?? slot?.room ?? "").trim();
      if (msg) target.noClassMessage = msg;
      continue;
    }

    if (slot?.subject && slot.subject.trim()) {
      const legacySlot = slot as DBTimeSlot & {
        start_time?: string;
        end_time?: string;
      };
      target.classes.push({
        id: slot.id,
        day,
        subject: slot.subject.trim(),
        startTime: slot.startTime ?? legacySlot.start_time ?? "",
        endTime: slot.endTime ?? legacySlot.end_time ?? "",
        room: slot.room || "",
        teacher: slot.teacher || "",
        notes: slot.notes || "",
        noClass: false,
        noClassMessage: "",
      });
    }
  }

  for (const day of DAYS_OF_WEEK) {
    grouped[day].classes.sort((a, b) => {
      const diff =
        parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime);
      if (diff !== 0) return diff;
      return (a.startTime || "").localeCompare(b.startTime || "");
    });
  }

  return grouped;
}

/**
 * Return visible day schedules for the Student portal:
 * Always Monday-Saturday, plus Sunday ONLY if >= 1 class is scheduled and Sunday is not marked No Class.
 */
export function getVisibleStudentDays(
  scheduleByDay: Record<DayName, DaySchedule>
): DaySchedule[] {
  const base = WEEKDAYS_AND_SATURDAY.map((day) => scheduleByDay[day]);
  const sunday = scheduleByDay.Sunday;
  if (sunday.classes.length > 0 && !sunday.isNoClass) {
    return [...base, sunday];
  }
  return base;
}

/**
 * Count scheduled subject periods excluding No Class day markers.
 */
export function countScheduledClasses(rawSlots?: DBTimeSlot[]): number {
  if (!Array.isArray(rawSlots)) return 0;
  return rawSlots.filter(
    (s) => !s?.noClass && s?.subject !== NO_CLASS_SUBJECT_MARKER && Boolean(s?.subject?.trim())
  ).length;
}

/**
 * Count days explicitly marked as No Class.
 */
export function countNoClassDays(rawSlots?: DBTimeSlot[]): number {
  const grouped = groupTimetableByDay(rawSlots);
  return DAYS_OF_WEEK.filter((d) => grouped[d].isNoClass).length;
}

/**
 * Flatten the 7-day schedule map back into DBTimeSlot[] for Supabase persistence.
 */
export function flattenDayScheduleToSlots(
  scheduleByDay: Record<DayName, DaySchedule>,
  batchId: string
): DBTimeSlot[] {
  const result: DBTimeSlot[] = [];
  for (const day of DAYS_OF_WEEK) {
    const entry = scheduleByDay[day];
    if (entry.isNoClass) {
      result.push({
        id: `noclass_${batchId}_${day}`,
        day,
        subject: NO_CLASS_SUBJECT_MARKER,
        startTime: "",
        endTime: "",
        room: "",
        teacher: "",
        noClass: true,
        noClassMessage: entry.noClassMessage.trim(),
      });
    }
    for (const cls of entry.classes) {
      result.push({
        id: cls.id,
        day,
        subject: cls.subject.trim(),
        startTime: cls.startTime || "",
        endTime: cls.endTime || "",
        room: (cls.room || "").trim(),
        teacher: (cls.teacher || "").trim(),
        notes: (cls.notes || "").trim(),
        noClass: false,
        noClassMessage: "",
      });
    }
  }
  return result;
}
