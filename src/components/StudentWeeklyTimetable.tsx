"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Calendar,
  CalendarOff,
  ChevronRight,
  Clock,
  FileText,
  MapPin,
  User,
} from "lucide-react";
import type { DBTimeSlot } from "@/lib/supabaseDb";
import {
  DayName,
  formatTimeSlot,
  getVisibleStudentDays,
  groupTimetableByDay,
} from "@/lib/timetableUtils";

interface StudentWeeklyTimetableProps {
  timetable?: DBTimeSlot[];
}

const swapTransition = { duration: 0.16, ease: "easeOut" } as const;

export default function StudentWeeklyTimetable({
  timetable,
}: StudentWeeklyTimetableProps) {
  const [selectedDay, setSelectedDay] = useState<DayName | null>(null);

  const scheduleByDay = useMemo(
    () => groupTimetableByDay(timetable),
    [timetable]
  );

  const visibleDays = useMemo(
    () => getVisibleStudentDays(scheduleByDay),
    [scheduleByDay]
  );

  // If Sunday is currently open and gets hidden via realtime update, fall back cleanly to the grid.
  const activeDay: DayName | null =
    selectedDay && visibleDays.some((d) => d.day === selectedDay)
      ? selectedDay
      : null;

  const activeDayData = activeDay ? scheduleByDay[activeDay] : null;

  return (
    <div className="w-full max-w-2xl mt-8 md:mt-10">
      <AnimatePresence mode="wait" initial={false}>
        {!activeDayData ? (
          <motion.div
            key="day-grid"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={swapTransition}
            className="space-y-4"
          >
            <div className="flex items-center justify-between px-1">
              <h3 className="text-sm font-bold text-slate-700 dark:text-zinc-200 flex items-center gap-2">
                <Calendar
                  size={16}
                  className="text-purple-600 dark:text-purple-400"
                />
                Weekly Subject Timetable
              </h3>
              <span className="text-xs font-medium text-slate-500 dark:text-zinc-400 tabular-nums">
                {visibleDays.length} days
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {visibleDays.map((dayInfo) => {
                const classCount = dayInfo.classes.length;
                const isOff = dayInfo.isNoClass || classCount === 0;

                return (
                  <motion.button
                    key={dayInfo.day}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSelectedDay(dayInfo.day)}
                    className="group min-h-[44px] text-left bg-white dark:bg-[#0b1120] border border-slate-200/80 dark:border-white/10 hover:border-purple-300 dark:hover:border-purple-500/40 rounded-2xl p-4 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-sm md:text-base text-slate-900 dark:text-white truncate">
                        {dayInfo.day}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5">
                        {dayInfo.isNoClass ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200/80 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20">
                            No Class
                          </span>
                        ) : classCount > 0 ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200/70 dark:bg-purple-500/10 dark:text-purple-300 dark:border-purple-500/20 tabular-nums">
                            {classCount} {classCount === 1 ? "Class" : "Classes"}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-500 border border-slate-200/70 dark:bg-white/5 dark:text-zinc-400 dark:border-white/10">
                            No Class
                          </span>
                        )}
                      </div>
                    </div>

                    <ChevronRight
                      size={16}
                      className={`shrink-0 transition-transform group-hover:translate-x-0.5 ${
                        isOff
                          ? "text-slate-400 dark:text-zinc-500"
                          : "text-purple-500 dark:text-purple-400"
                      }`}
                    />
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key={`day-detail-${activeDayData.day}`}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            transition={swapTransition}
            className="space-y-4"
          >
            {/* Day Detail Header with Back Button */}
            <div className="flex items-center justify-between gap-3 bg-white dark:bg-[#0b1120] border border-slate-200/80 dark:border-white/10 rounded-2xl p-3 md:p-4 shadow-sm">
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                aria-label="Back to weekly timetable days"
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-zinc-200 font-bold text-xs md:text-sm flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
              >
                <ArrowLeft size={16} />
                <span>Back</span>
              </button>

              <div className="flex items-center gap-2.5 min-w-0">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 text-purple-700 border border-purple-200/80 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/25 text-xs md:text-sm font-bold">
                  <Calendar size={14} />
                  {activeDayData.day}
                </span>
                {!activeDayData.isNoClass && activeDayData.classes.length > 0 && (
                  <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400 tabular-nums hidden sm:inline">
                    {activeDayData.classes.length}{" "}
                    {activeDayData.classes.length === 1 ? "Subject" : "Subjects"}
                  </span>
                )}
              </div>
            </div>

            {/* Day Content: No Class State vs Subject List */}
            {activeDayData.isNoClass || activeDayData.classes.length === 0 ? (
              <div className="bg-white dark:bg-[#0b1120] border border-slate-200/80 dark:border-white/10 rounded-2xl p-8 text-center shadow-sm space-y-3">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <CalendarOff size={22} />
                </div>
                <div className="space-y-1">
                  <h4 className="text-base md:text-lg font-bold text-slate-900 dark:text-white">
                    No Class
                  </h4>
                  <p className="text-xs md:text-sm text-slate-600 dark:text-zinc-300 max-w-md mx-auto leading-relaxed">
                    {activeDayData.noClassMessage
                      ? activeDayData.noClassMessage
                      : `No classes scheduled for ${activeDayData.day}.`}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {activeDayData.classes.map((slot, idx) => {
                  const timeLabel =
                    slot.startTime && slot.endTime
                      ? `${formatTimeSlot(slot.startTime)} - ${formatTimeSlot(slot.endTime)}`
                      : slot.startTime
                        ? formatTimeSlot(slot.startTime)
                        : "Regular";

                  return (
                    <div
                      key={slot.id || `${activeDayData.day}-${idx}`}
                      className="bg-white dark:bg-[#0b1120] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 md:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-2 min-w-0">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200/70 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/25">
                            {slot.subject}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs md:text-sm text-slate-600 dark:text-zinc-300">
                          <span className="inline-flex items-center gap-1.5 font-semibold tabular-nums">
                            <Clock
                              size={14}
                              className="text-slate-400 dark:text-zinc-400 shrink-0"
                            />
                            {timeLabel}
                          </span>

                          {slot.room && (
                            <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-zinc-400">
                              <MapPin size={14} className="shrink-0" />
                              {slot.room}
                            </span>
                          )}

                          {slot.notes && (
                            <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-zinc-400">
                              <FileText size={14} className="shrink-0" />
                              {slot.notes}
                            </span>
                          )}
                        </div>
                      </div>

                      {slot.teacher && (
                        <div className="inline-flex items-center gap-1.5 self-start sm:self-center px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-zinc-200 shrink-0">
                          <User
                            size={13}
                            className="text-slate-400 dark:text-zinc-400"
                          />
                          <span>{slot.teacher}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
