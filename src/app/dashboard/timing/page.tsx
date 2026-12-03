"use client";
import { useState, useEffect, useSyncExternalStore } from "react";
import { useAuth } from "@/context/AuthContext";
import { subscribeToBatches, saveBatchTiming } from "@/lib/supabaseDb";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Clock, Save, Edit2, Calendar } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import AdminTimetableEditor from "@/components/AdminTimetableEditor";
import {
  countNoClassDays,
  countScheduledClasses,
  formatTimeSlot,
  isValidTimeRange,
} from "@/lib/timetableUtils";
import toast from "react-hot-toast";

const emptySubscribe = () => () => {};

export default function TimingPage() {
  const { user } = useAuth();
  const [batches, setBatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savingTiming, setSavingTiming] = useState(false);
  const [timeForm, setTimeForm] = useState({ start: "", end: "" });
  const [selectedScheduleBatchId, setSelectedScheduleBatchId] = useState<
    string | null
  >(null);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  useEffect(() => {
    if (user?.institutionCode) {
      const unsubscribe = subscribeToBatches(user.institutionCode, (list) => {
        setBatches(list);
        setLoading(false);
      });
      return () => unsubscribe();
    }
  }, [user?.institutionCode]);

  const startEditing = (batch: any) => {
    setEditingId(batch.id);
    setTimeForm({
      start: batch.timing?.start || "",
      end: batch.timing?.end || "",
    });
  };

  const saveTiming = async (batchId: string) => {
    if (!user?.institutionCode || savingTiming) return;
    if (!timeForm.start || !timeForm.end) {
      toast.error("Please select both start and end times.");
      return;
    }
    if (!isValidTimeRange(timeForm.start, timeForm.end)) {
      toast.error("End time must be after start time.");
      return;
    }

    setSavingTiming(true);
    try {
      await saveBatchTiming(user.institutionCode, batchId, {
        start: timeForm.start,
        end: timeForm.end,
      });
      setEditingId(null);
      toast.success("Batch timing updated!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to update timing.");
    } finally {
      setSavingTiming(false);
    }
  };

  const selectedScheduleBatch = selectedScheduleBatchId
    ? batches.find((b) => b.id === selectedScheduleBatchId) || null
    : null;

  if (!mounted) return null;

  return (
    <div className="min-h-screen text-slate-900 dark:text-zinc-100 transition-colors duration-300 p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-black tracking-tight flex items-center gap-2">
              <Clock className="text-purple-600" size={32} /> Class Schedule &
              Timetable
            </h1>
            <p className="text-slate-500 dark:text-zinc-400 text-sm font-medium">
              Set batch timings and weekly day-by-day schedules
            </p>
          </div>
          <ThemeToggle compact />
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {!selectedScheduleBatch ? (
            <motion.div
              key="batch-cards"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <AnimatePresence>
                  {batches.map((batch) => {
                    const periodCount = countScheduledClasses(batch.timetable);
                    const offDaysCount = countNoClassDays(batch.timetable);

                    return (
                      <motion.div
                        layout
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.22, ease: "easeInOut" }}
                        key={batch.id}
                        className={`gpu-animated p-6 rounded-2xl border transition-all duration-300 relative overflow-hidden group flex flex-col justify-between ${
                          editingId === batch.id
                            ? "bg-white dark:bg-zinc-900 border-purple-500 shadow-xl ring-2 ring-purple-500/20"
                            : "bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 shadow-md hover:shadow-lg"
                        }`}
                      >
                        <div>
                          <div className="flex justify-between items-start mb-6">
                            <div>
                              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                                {batch.name}
                              </h2>
                              <p className="text-xs text-slate-400 dark:text-zinc-500 font-bold uppercase tracking-wider">
                                {batch.students?.length || 0} Students
                              </p>
                            </div>
                            {editingId !== batch.id && (
                              <button
                                onClick={() => startEditing(batch)}
                                className="p-2 bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/80 rounded-full hover:bg-purple-50 dark:hover:bg-purple-900/30 text-slate-600 dark:text-slate-300 hover:text-purple-600 dark:hover:text-purple-400 transition"
                                title="Edit General Timing"
                              >
                                <Edit2 size={16} />
                              </button>
                            )}
                          </div>

                          {editingId === batch.id ? (
                            <motion.div
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              className="space-y-4 mb-4"
                            >
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase mb-1 block">
                                    Start Time
                                  </label>
                                  <input
                                    type="time"
                                    value={timeForm.start}
                                    onChange={(e) =>
                                      setTimeForm({
                                        ...timeForm,
                                        start: e.target.value,
                                      })
                                    }
                                    className="w-full bg-slate-50 dark:bg-black border border-slate-200 dark:border-zinc-800 rounded-xl p-2 text-sm font-bold outline-none focus:border-purple-500 text-slate-900 dark:text-white transition"
                                  />
                                </div>
                                <div>
                                  <label className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase mb-1 block">
                                    End Time
                                  </label>
                                  <input
                                    type="time"
                                    value={timeForm.end}
                                    onChange={(e) =>
                                      setTimeForm({
                                        ...timeForm,
                                        end: e.target.value,
                                      })
                                    }
                                    className="w-full bg-slate-50 dark:bg-black border border-slate-200 dark:border-zinc-800 rounded-xl p-2 text-sm font-bold outline-none focus:border-purple-500 text-slate-900 dark:text-white transition"
                                  />
                                </div>
                              </div>
                              <div className="flex gap-2 pt-2">
                                <button
                                  onClick={() => setEditingId(null)}
                                  className="flex-1 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 border border-slate-200 dark:border-zinc-700/80 transition"
                                >
                                  Cancel
                                </button>
                                <button
                                  onClick={() => saveTiming(batch.id)}
                                  disabled={savingTiming}
                                  className="flex-1 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 dark:bg-purple-600 dark:hover:bg-purple-500 disabled:opacity-60 text-white transition flex items-center justify-center gap-1 shadow-md shadow-purple-600/20"
                                >
                                  <Save size={14} /> {savingTiming ? "Saving..." : "Save"}
                                </button>
                              </div>
                            </motion.div>
                          ) : (
                            <div className="flex items-center gap-4 mb-6">
                              <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-400 rounded-2xl flex items-center justify-center">
                                <Clock size={20} />
                              </div>
                              <div>
                                <div className="text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                                  {formatTimeSlot(batch.timing?.start)}
                                </div>
                                <div className="text-xs font-bold text-slate-400 uppercase tabular-nums">
                                  To {formatTimeSlot(batch.timing?.end)}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="pt-4 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                          <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium tabular-nums">
                            {periodCount > 0
                              ? `${periodCount} weekly ${periodCount === 1 ? "period" : "periods"}`
                              : offDaysCount > 0
                                ? `${offDaysCount} ${offDaysCount === 1 ? "day" : "days"} marked off`
                                : "No periods configured"}
                          </span>
                          <button
                            onClick={() => {
                              setEditingId(null);
                              setSelectedScheduleBatchId(batch.id);
                            }}
                            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/40 border border-purple-200 dark:border-purple-800/50 transition flex items-center gap-1.5 shadow-sm"
                          >
                            <Calendar size={14} /> Weekly Schedule
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>

              {batches.length === 0 && !loading && (
                <div className="text-center py-20 text-slate-400">
                  No batches found. Create one in the Dashboard first.
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key={`batch-schedule-${selectedScheduleBatch.id}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 md:p-6 shadow-md space-y-6"
            >
              {/* Batch Header & General Start/End Timing Block */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-zinc-800">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setSelectedScheduleBatchId(null);
                    }}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 border border-slate-200 dark:border-zinc-700/80 text-slate-700 dark:text-zinc-200 font-bold text-xs md:text-sm flex items-center gap-2 transition-colors"
                  >
                    <ArrowLeft size={16} />
                    <span>Batches</span>
                  </button>
                  <div>
                    <h2 className="text-xl font-black text-slate-900 dark:text-white">
                      {selectedScheduleBatch.name}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                      {selectedScheduleBatch.students?.length || 0} Students
                    </p>
                  </div>
                </div>

                {/* General Batch Class Schedule Timing */}
                {editingId === selectedScheduleBatch.id ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="time"
                      value={timeForm.start}
                      onChange={(e) =>
                        setTimeForm({ ...timeForm, start: e.target.value })
                      }
                      className="bg-slate-50 dark:bg-black border border-slate-200 dark:border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-purple-500"
                    />
                    <span className="text-xs text-slate-400">to</span>
                    <input
                      type="time"
                      value={timeForm.end}
                      onChange={(e) =>
                        setTimeForm({ ...timeForm, end: e.target.value })
                      }
                      className="bg-slate-50 dark:bg-black border border-slate-200 dark:border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-purple-500"
                    />
                    <button
                      type="button"
                      onClick={() => saveTiming(selectedScheduleBatch.id)}
                      disabled={savingTiming}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white flex items-center gap-1 transition-colors"
                    >
                      <Save size={13} /> {savingTiming ? "Saving..." : "Save"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 bg-slate-50 dark:bg-zinc-950/80 border border-slate-200 dark:border-zinc-800 rounded-xl px-3.5 py-2">
                    <Clock
                      size={16}
                      className="text-purple-600 dark:text-purple-400 shrink-0"
                    />
                    <div className="text-xs md:text-sm font-bold text-slate-800 dark:text-zinc-100 tabular-nums">
                      {formatTimeSlot(selectedScheduleBatch.timing?.start)} -{" "}
                      {formatTimeSlot(selectedScheduleBatch.timing?.end)}
                    </div>
                    <button
                      type="button"
                      onClick={() => startEditing(selectedScheduleBatch)}
                      className="p-1.5 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/30 text-slate-500 dark:text-zinc-400 hover:text-purple-600 dark:hover:text-purple-400 transition-colors"
                      title="Edit Class Schedule Timing"
                    >
                      <Edit2 size={14} />
                    </button>
                  </div>
                )}
              </div>

              <AdminTimetableEditor
                key={selectedScheduleBatch.id}
                batch={selectedScheduleBatch}
                institutionCode={user?.institutionCode || ""}
                onSaved={() => {
                  toast.success("Weekly timetable saved successfully!");
                }}
                onError={(msg) => toast.error(msg)}
                onCancel={() => setSelectedScheduleBatchId(null)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
