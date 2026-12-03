import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  NO_CLASS_SUBJECT_MARKER,
  countNoClassDays,
  countScheduledClasses,
  flattenDayScheduleToSlots,
  formatTimeSlot,
  getVisibleStudentDays,
  groupTimetableByDay,
  isValidTimeRange,
  mapTimetableRow,
  normalizeDay,
} from "./timetableUtils";

describe("timetableUtils", () => {
  it("normalizes canonical and abbreviated day names", () => {
    assert.equal(normalizeDay("mon"), "Monday");
    assert.equal(normalizeDay("TUES"), "Tuesday");
    assert.equal(normalizeDay("wednesday"), "Wednesday");
    assert.equal(normalizeDay("Thur"), "Thursday");
    assert.equal(normalizeDay("fri"), "Friday");
    assert.equal(normalizeDay("sat"), "Saturday");
    assert.equal(normalizeDay("Sun"), "Sunday");
    assert.equal(normalizeDay(""), "Monday");
  });

  it("formats 24h HH:MM and HH:MM:SS times and preserves legacy strings", () => {
    assert.equal(formatTimeSlot("00:05"), "12:05 AM");
    assert.equal(formatTimeSlot("09:30"), "9:30 AM");
    assert.equal(formatTimeSlot("9:05:00"), "9:05 AM");
    assert.equal(formatTimeSlot("12:00"), "12:00 PM");
    assert.equal(formatTimeSlot("17:45"), "5:45 PM");
    assert.equal(formatTimeSlot("25:00"), "25:00");
    assert.equal(formatTimeSlot("10:75"), "10:75");
    assert.equal(formatTimeSlot("09:30 AM"), "09:30 AM");
    assert.equal(formatTimeSlot("", "--:--"), "--:--");
  });

  it("validates time ranges chronologically", () => {
    assert.equal(isValidTimeRange("09:00", "10:00"), true);
    assert.equal(isValidTimeRange("9:00", "10:30"), true);
    assert.equal(isValidTimeRange("10:00", "10:00"), false);
    assert.equal(isValidTimeRange("14:00", "09:00"), false);
    assert.equal(isValidTimeRange("", "10:00"), false);
  });

  it("maps regular and No Class Supabase rows safely", () => {
    assert.deepEqual(mapTimetableRow(null), {
      id: "",
      day: "Monday",
      subject: "",
      startTime: "",
      endTime: "",
      room: "",
      teacher: "",
      notes: "",
      noClass: false,
      noClassMessage: "",
    });

    const noClassSlot = mapTimetableRow({
      id: "noclass_b1_Sunday",
      day: "sun",
      subject: NO_CLASS_SUBJECT_MARKER,
      room: "Weekly holiday",
    });
    assert.equal(noClassSlot.day, "Sunday");
    assert.equal(noClassSlot.noClass, true);
    assert.equal(noClassSlot.noClassMessage, "Weekly holiday");

    const regularSlot = mapTimetableRow({
      id: "s1",
      day: "tue",
      subject: "Physics",
      start_time: "09:00",
      end_time: "10:00",
      room: "Lab 1",
      teacher: "Dr. Verma",
    });
    assert.equal(regularSlot.day, "Tuesday");
    assert.equal(regularSlot.startTime, "09:00");
    assert.equal(regularSlot.endTime, "10:00");
    assert.equal(regularSlot.noClass, false);
  });

  it("groups slots by day and sorts chronologically even for single-digit hours", () => {
    const grouped = groupTimetableByDay([
      {
        id: "2",
        day: "Monday",
        subject: "Chemistry",
        startTime: "10:00",
        endTime: "11:00",
      },
      {
        id: "1",
        day: "mon",
        subject: "Physics",
        startTime: "9:00",
        endTime: "10:00",
      },
      {
        id: "3",
        day: "Wednesday",
        subject: NO_CLASS_SUBJECT_MARKER,
        startTime: "",
        endTime: "",
        noClass: true,
        noClassMessage: "Test prep day",
      },
    ]);

    assert.equal(grouped.Monday.classes.length, 2);
    assert.equal(grouped.Monday.classes[0].subject, "Physics");
    assert.equal(grouped.Monday.classes[1].subject, "Chemistry");
    assert.equal(grouped.Wednesday.isNoClass, true);
    assert.equal(grouped.Wednesday.noClassMessage, "Test prep day");
  });

  it("shows Sunday to students only when scheduled and not marked No Class", () => {
    const withoutSunday = groupTimetableByDay([
      { id: "1", day: "Monday", subject: "Math", startTime: "09:00", endTime: "10:00" },
    ]);
    assert.equal(getVisibleStudentDays(withoutSunday).length, 6);

    const withSundayClass = groupTimetableByDay([
      { id: "1", day: "Sunday", subject: "Extra Class", startTime: "10:00", endTime: "11:00" },
    ]);
    assert.equal(getVisibleStudentDays(withSundayClass).length, 7);

    const withSundayNoClass = groupTimetableByDay([
      { id: "1", day: "Sunday", subject: "Extra Class", startTime: "10:00", endTime: "11:00" },
      { id: "nc", day: "Sunday", subject: NO_CLASS_SUBJECT_MARKER, startTime: "", endTime: "", noClass: true },
    ]);
    assert.equal(getVisibleStudentDays(withSundayNoClass).length, 6);
  });

  it("counts classes and No Class days and flattens round-trip cleanly", () => {
    const grouped = groupTimetableByDay([
      { id: "1", day: "Monday", subject: "Math", startTime: "09:00", endTime: "10:00" },
      { id: "nc", day: "Saturday", subject: NO_CLASS_SUBJECT_MARKER, startTime: "", endTime: "", noClass: true, noClassMessage: "Holiday" },
    ]);
    const flat = flattenDayScheduleToSlots(grouped, "batch_1");
    assert.equal(countScheduledClasses(flat), 1);
    assert.equal(countNoClassDays(flat), 1);
  });
});
