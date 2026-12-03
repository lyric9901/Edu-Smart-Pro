"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Calendar,
  CalendarOff,
  Check,
  ChevronRight,
  Clock,
  MapPin,
  Plus,
  Save,
  Trash2,
  User,
} from "lucide-react";
import { DBTimeSlot, saveTimetable } from "@/lib/supabaseDb";
import {
  DAYS_OF_WEEK,
  DayName,
  DaySchedule,
  flattenDayScheduleToSlots,
  formatTimeSlot,
  groupTimetableByDay,
  isValidTimeRange,
} from "@/lib/timetableUtils";

interface AdminTimetableEditorProps {
  batch: {
    id: string;
    name: string;
    timing?: { start?: string; end?: string };
    timetable?: DBTimeSlot[];
  };
  institutionCode: string;
  onSaved?: () => void;
  onError?: (message: string) => void;
  onCancel?: () => void;
}

const swapTransition = { duration: 0.16, ease: "easeOut" } as const;

export default function AdminTimetableEditor({
  batch,
  institutionCode,
  onSaved,
  onError,
  onCancel,
}: AdminTimetableEditorProps) {
  const [scheduleByDay, setScheduleByDay] = useState<
    Record<DayName, DaySchedule>
  >(() => groupTimetableByDay(batch.timetable));
  const [prevTimetable, setPrevTimetable] = useState(batch.timetable);
  const [selectedDay, setSelectedDay] = useState<DayName | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  if (batch.timetable !== prevTimetable) {
    setPrevTimetable(batch.timetable);
    if (!isDirty) {
      setScheduleByDay(groupTimetableByDay(batch.timetable));
    }
  }

  const [newSubject, setNewSubject] = useState({
    subject: "",
    startTime: batch.timing?.start || "09:00",
    endTime: batch.timing?.end || "10:00",
    teacher: "",
    room: "",
  });

  const totalClasses = useMemo(
    () =>
      DAYS_OF_WEEK.reduce(
        (sum, day) => sum + scheduleByDay[day].classes.length,
        0
      ),
    [scheduleByDay]
  );

  const activeDayData = selectedDay ? scheduleByDay[selectedDay] : null;

  const handleToggleNoClass = (day: DayName, checked: boolean) => {
    setScheduleByDay((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        isNoClass: checked,
      },
    }));
    setIsDirty(true);
  };

  const handleNoClassMessageChange = (day: DayName, message: string) => {
    setScheduleByDay((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        noClassMessage: message,
      },
    }));
    setIsDirty(true);
  };

  const handleAddSubject = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedDay) return;
    if (
      !newSubject.subject.trim() ||
      !newSubject.startTime ||
      !newSubject.endTime
    ) {
      onError?.("Please provide subject, start time, and end time.");
      return;
    }
    if (!isValidTimeRange(newSubject.startTime, newSubject.endTime)) {
      onError?.("End time must be after start time.");
      return;
    }

    const slot: DBTimeSlot = {
      id: `slot_${batch.id}_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 7)}`,
      day: selectedDay,
      subject: newSubject.subject.trim(),
      startTime: newSubject.startTime,
      endTime: newSubject.endTime,
      teacher: newSubject.teacher.trim(),
      room: newSubject.room.trim(),
      noClass: false,
      noClassMessage: "",
    };

    setScheduleByDay((prev) => {
      const updatedClasses = [...prev[selectedDay].classes, slot].sort((a, b) =>
        (a.startTime || "").localeCompare(b.startTime || "")
      );
      return {
        ...prev,
        [selectedDay]: {
          ...prev[selectedDay],
          classes: updatedClasses,
        },
      };
    });

    setNewSubject((prev) => ({
      ...prev,
      subject: "",
      teacher: "",
      room: "",
    }));
    setIsDirty(true);
  };

  const handleRemoveSubject = (day: DayName, slotId: string) => {
    setScheduleByDay((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        classes: prev[day].classes.filter((c) => c.id !== slotId),
      },
    }));
    setIsDirty(true);
  };

  const handleSave = async () => {
    if (!institutionCode || saving) return;
    setSaving(true);
    try {
      const payload = flattenDayScheduleToSlots(scheduleByDay, batch.id);
      await saveTimetable(institutionCode, batch.id, payload);
      setIsDirty(false);
      onSaved?.();
    } catch (err) {
      console.error("Error saving timetable:", err);
      onError?.("Failed to save weekly timetable.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <AnimatePresence mode="wait" initial={false}>
        {!activeDayData ? (
          <motion.div
            key="admin-day-grid"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={swapTransition}
            className="space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Calendar
                    size={16}
                    className="text-purple-600 dark:text-purple-400"
                  />
                  Weekly Subject Timetable
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                  Select a day to add subjects or mark No Class ({totalClasses}{" "}
                  total {totalClasses === 1 ? "period" : "periods"})
                </p>
              </div>
              {isDirty && (
                <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 px-2.5 py-1 rounded-lg">
                  Unsaved changes
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              {DAYS_OF_WEEK.map((day) => {
                const info = scheduleByDay[day];
                const count = info.classes.length;

                return (
                  <motion.button
                    key={day}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSelectedDay(day)}
                    className="group min-h-[44px] text-left bg-slate-50 dark:bg-zinc-950/80 hover:bg-white dark:hover:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:border-purple-400 dark:hover:border-purple-500/50 rounded-2xl p-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-sm md:text-base text-slate-900 dark:text-white truncate flex items-center gap-2">
                        <span>{day}</span>
                      </div>
                      <div className="mt-1">
                        {info.isNoClass ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200/80 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20 max-w-full truncate">
                            No Class
                            {info.noClassMessage
                              ? `: ${info.noClassMessage}`
                              : ""}
                          </span>
                        ) : count > 0 ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200/70 dark:bg-purple-500/10 dark:text-purple-300 dark:border-purple-500/20 tabular-nums">
                            {count} {count === 1 ? "Subject" : "Subjects"}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-500 border border-slate-200/70 dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-800">
                            No subjects
                          </span>
                        )}
                      </div>
                    </div>

                    <ChevronRight
                      size={16}
                      className="shrink-0 text-slate-400 dark:text-zinc-500 group-hover:text-purple-500 dark:group-hover:text-purple-400 group-hover:translate-x-0.5 transition-transform"
                    />
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key={`admin-day-detail-${activeDayData.day}`}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            transition={swapTransition}
            className="space-y-5"
          >
            {/* Day Detail Header */}
            <div className="flex items-center justify-between gap-3 bg-slate-50 dark:bg-zinc-950/80 border border-slate-200 dark:border-zinc-800 rounded-2xl p-3">
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                aria-label="Back to all days"
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-700/80 text-slate-700 dark:text-zinc-200 font-bold text-xs md:text-sm flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
              >
                <ArrowLeft size={16} />
                <span>All Days</span>
              </button>

              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 text-purple-700 border border-purple-200/80 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/25 text-xs md:text-sm font-bold">
                <Calendar size={14} />
                {activeDayData.day}
              </span>
            </div>

            {/* No Class Checkbox + Custom Message */}
            <div className="bg-slate-50 dark:bg-zinc-950/80 border border-slate-200 dark:border-zinc-800 rounded-2xl p-4 space-y-3">
              <label className="flex items-center gap-3 cursor-pointer select-none min-h-[44px]">
                <span className="relative flex items-center justify-center">
                  <input
                    type="checkbox"
                    checked={activeDayData.isNoClass}
                    onChange={(e) =>
                      handleToggleNoClass(activeDayData.day, e.target.checked)
                    }
                    className="peer sr-only"
                  />
                  <span className="w-5 h-5 rounded-md border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 peer-checked:bg-amber-500 peer-checked:border-amber-500 peer-focus-visible:ring-2 peer-focus-visible:ring-purple-500 flex items-center justify-center transition-colors">
                    {activeDayData.isNoClass && (
                      <Check size={14} className="text-white" strokeWidth={3} />
                    )}
                  </span>
                </span>
                <div>
                  <span className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <CalendarOff
                      size={15}
                      className="text-amber-600 dark:text-amber-400"
                    />
                    No Class
                  </span>
                  <span className="block text-xs text-slate-500 dark:text-zinc-400">
                    Mark {activeDayData.day} as off and show a custom message to
                    students
                  </span>
                </div>
              </label>

              {activeDayData.isNoClass && (
                <div className="pt-1">
                  <label
                    htmlFor={`noclass-msg-${activeDayData.day}`}
                    className="block text-xs font-semibold text-slate-600 dark:text-zinc-300 mb-1.5"
                  >
                    Custom message for students
                  </label>
                  <input
                    id={`noclass-msg-${activeDayData.day}`}
                    type="text"
                    value={activeDayData.noClassMessage}
                    onChange={(e) =>
                      handleNoClassMessageChange(
                        activeDayData.day,
                        e.target.value
                      )
                    }
                    placeholder="e.g., Weekly off, Test preparation holiday, Self-study day"
                    className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 outline-none focus:border-purple-500 transition-colors"
                  />
                </div>
              )}
            </div>

            {/* Add Subject Form */}
            <form
              onSubmit={handleAddSubject}
              className="bg-slate-50 dark:bg-zinc-950/80 border border-slate-200 dark:border-zinc-800 rounded-2xl p-4 space-y-3"
            >
              <div className="text-xs font-bold text-purple-600 dark:text-purple-400 flex items-center gap-1.5">
                <Plus size={14} /> Add Subject to {activeDayData.day}
              </div>

              {activeDayData.isNoClass && (
                <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/20 rounded-xl px-3 py-2">
                  No Class is currently checked for {activeDayData.day}.
                  Students will see your No Class message until you uncheck it.
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-3">
                  <label
                    htmlFor={`subject-name-${activeDayData.day}`}
                    className="block text-xs font-semibold text-slate-500 dark:text-zinc-400 mb-1"
                  >
                    Subject
                  </label>
                  <input
                    id={`subject-name-${activeDayData.day}`}
                    type="text"
                    placeholder="e.g. Physics, Mathematics"
                    value={newSubject.subject}
                    onChange={(e) =>
                      setNewSubject({ ...newSubject, subject: e.target.value })
                    }
                    className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-600 outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`subject-start-${activeDayData.day}`}
                    className="block text-xs font-semibold text-slate-500 dark:text-zinc-400 mb-1"
                  >
                    Start Time
                  </label>
                  <input
                    id={`subject-start-${activeDayData.day}`}
                    type="time"
                    value={newSubject.startTime}
                    onChange={(e) =>
                      setNewSubject({
                        ...newSubject,
                        startTime: e.target.value,
                      })
                    }
                    className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-sm font-semibold text-slate-900 dark:text-white outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`subject-end-${activeDayData.day}`}
                    className="block text-xs font-semibold text-slate-500 dark:text-zinc-400 mb-1"
                  >
                    End Time
                  </label>
                  <input
                    id={`subject-end-${activeDayData.day}`}
                    type="time"
                    value={newSubject.endTime}
                    onChange={(e) =>
                      setNewSubject({ ...newSubject, endTime: e.target.value })
                    }
                    className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-sm font-semibold text-slate-900 dark:text-white outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`subject-teacher-${activeDayData.day}`}
                    className="block text-xs font-semibold text-slate-500 dark:text-zinc-400 mb-1"
                  >
                    Teacher (Opt)
                  </label>
                  <input
                    id={`subject-teacher-${activeDayData.day}`}
                    type="text"
                    placeholder="e.g. Dr. Verma"
                    value={newSubject.teacher}
                    onChange={(e) =>
                      setNewSubject({ ...newSubject, teacher: e.target.value })
                    }
                    className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-600 outline-none focus:border-purple-500"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label
                    htmlFor={`subject-room-${activeDayData.day}`}
                    className="block text-xs font-semibold text-slate-500 dark:text-zinc-400 mb-1"
                  >
                    Room / Notes (Opt)
                  </label>
                  <input
                    id={`subject-room-${activeDayData.day}`}
                    type="text"
                    placeholder="e.g. Room 102, Bring lab manual"
                    value={newSubject.room}
                    onChange={(e) =>
                      setNewSubject({ ...newSubject, room: e.target.value })
                    }
                    className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-600 outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[44px] py-2.5 rounded-xl text-xs md:text-sm font-bold bg-purple-600 hover:bg-purple-700 dark:bg-purple-600 dark:hover:bg-purple-500 text-white transition-colors flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Plus size={16} /> Add to {activeDayData.day}
              </button>
            </form>

            {/* Day Subjects List */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h4 className="text-xs font-bold text-slate-500 dark:text-zinc-400">
                  {activeDayData.day} Subjects ({activeDayData.classes.length})
                </h4>
              </div>

              {activeDayData.classes.length === 0 ? (
                <div className="text-center py-6 rounded-2xl border border-dashed border-slate-200 dark:border-zinc-800 text-xs md:text-sm text-slate-500 dark:text-zinc-400">
                  No subjects added for {activeDayData.day} yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {activeDayData.classes.map((slot, idx) => (
                    <div
                      key={slot.id || `${activeDayData.day}-${idx}`}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-zinc-950/80 border border-slate-200 dark:border-zinc-800"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300">
                            {slot.subject}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-zinc-300 tabular-nums">
                            <Clock size={12} />
                            {formatTimeSlot(slot.startTime)} -{" "}
                            {formatTimeSlot(slot.endTime)}
                          </span>
                        </div>
                        {(slot.teacher || slot.room) && (
                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-zinc-400">
                            {slot.teacher && (
                              <span className="inline-flex items-center gap-1">
                                <User size={12} />
                                {slot.teacher}
                              </span>
                            )}
                            {slot.room && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin size={12} />
                                {slot.room}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          handleRemoveSubject(activeDayData.day, slot.id)
                        }
                        aria-label={`Remove ${slot.subject}`}
                        className="min-h-[36px] min-w-[36px] p-2 text-slate-400 hover:text-red-500 dark:hover:text-red-400 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors flex items-center justify-center shrink-0"
                        title="Delete Subject"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer Save / Cancel Bar */}
      <div className="pt-3 border-t border-slate-200 dark:border-zinc-800 flex items-center gap-3">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 min-h-[44px] py-2.5 rounded-xl text-sm font-bold text-slate-700 dark:text-zinc-200 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 border border-slate-200 dark:border-zinc-700/80 transition-colors"
          >
            Back to Batches
          </button>
        )}
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="flex-1 min-h-[44px] py-2.5 rounded-xl text-sm font-bold bg-purple-600 text-white hover:bg-purple-700 dark:bg-purple-600 dark:hover:bg-purple-500 disabled:opacity-60 transition-colors flex items-center justify-center gap-2 shadow-sm"
        >
          <Save size={16} />
          <span>{saving ? "Saving..." : "Save Timetable"}</span>
        </button>
      </div>
    </div>
  );
}
