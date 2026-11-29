"use client";
import { z } from "zod";
import toast from "react-hot-toast";

import { useState, useEffect, useMemo, useRef, useCallback, useSyncExternalStore, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { 
    getInstitution, 
    getBatches, 
    subscribeToBatches, 
    subscribeToStudentData,
    subscribeToNotices, 
    subscribeToUser, 
    dismissNotices, 
    updateStudentProfile 
} from "@/lib/supabaseDb"; 
import { motion, AnimatePresence } from "framer-motion";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import {
    CheckCircle, IndianRupee, Bell, PieChart, Clock,
    Settings, Plus, LogOut, X, Shield,
    ChevronRight, ChevronLeft, LayoutDashboard, TrendingUp, AlertCircle,
    Home, BookOpen, Users, Palette, Trash2
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { initPushNotifications } from "@/lib/notifications";

// --- ZOD SCHEMAS ---
const childSchema = z.object({
    name: z.string().min(3, "Name must be at least 3 characters long"),
    phone: z.string().min(1, "Contact detail is required"), 
});

const passwordSchema = z.object({
    current: z.string().min(1, "Current password is required"),
    new: z.string().min(6, "New password must be at least 6 characters"),
    confirm: z.string()
}).refine((data) => data.new === data.confirm, {
    message: "New passwords do not match",
    path: ["confirm"], 
});

const Skeleton = ({ className }) => (
    <div className={`animate-pulse bg-slate-200/75 dark:bg-white/10 backdrop-blur-md rounded-2xl ${className}`} />
);

// Helper: normalize timestamp / date / number to epoch ms
function getTimestamp(val: any) {
    if (!val) return 0;
    if (typeof val === 'number') return val;
    if (val?.toDate && typeof val.toDate === 'function') return val.toDate().getTime();
    return new Date(val).getTime();
}

// Use framer-motion's predefined easing names with `as const` for proper type narrowing
const springConfig = { duration: 0.18, ease: "easeOut" } as const;
const fastSpringConfig = { duration: 0.15, ease: "easeOut" } as const;
const modalSpring = { duration: 0.18, ease: "easeOut" } as const;

const pageVariants = {
    hidden: { opacity: 0, y: 8 },
    visible: { opacity: 1, y: 0, transition: springConfig },
    exit: { opacity: 0, y: -6, transition: { duration: 0.12, ease: "easeIn" } }
} as const;

const viewVariants = {
    hidden: (direction: any) => ({ opacity: 0, x: direction === 'right' ? 14 : -14 }),
    visible: { opacity: 1, x: 0, transition: fastSpringConfig },
    exit: (direction: any) => ({ opacity: 0, x: direction === 'right' ? -14 : 14, transition: { duration: 0.12 } })
};

const emptySubscribe = () => () => {};

function StudentContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { user: adminUser } = useAuth(); 

    const [students, setStudents] = useState([]);
    const [activeStudentIndex, setActiveStudentIndex] = useState(0);
    const [activeTab, setActiveTab] = useState(() => searchParams.get("tab") || "dashboard");
    const [loading, setLoading] = useState(true);
    const [notices, setNotices] = useState([]);
    const [userNotifications, setUserNotifications] = useState<any[]>([]);
    const [dismissedNoticeIds, setDismissedNoticeIds] = useState<string[]>(() => {
        if (typeof window === "undefined") return [];
        try {
            const stored = localStorage.getItem("eduSmartDismissedNotices");
            return stored ? JSON.parse(stored) : [];
        } catch {
            return [];
        }
    });

    const seenInCurrentInboxRef = useRef<Set<string>>(new Set());
    const prevTabRef = useRef<string>("dashboard");

    const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
    const [schoolName, setSchoolName] = useState("Loading...");

    const [assignments, setAssignments] = useState([]);
    const [viewDate, setViewDate] = useState(new Date());

    const [showProfileModal, setShowProfileModal] = useState(false);
    const [showSettingsModal, setShowSettingsModal] = useState(false);
    const [settingsView, setSettingsView] = useState("main");
    const [settingsDirection, setSettingsDirection] = useState('right');
    const [showAddModal, setShowAddModal] = useState(false);

    const [addForm, setAddForm] = useState({ name: "", phone: "" });
    const [addError, setAddError] = useState("");
    const [passForm, setPassForm] = useState({ current: "", new: "", confirm: "" });
    const [passMsg, setPassMsg] = useState({ text: "", type: "" });

    // Handle deep link tab query param (e.g. ?tab=notices)
    useEffect(() => {
        const tabParam = searchParams.get("tab");
        if (tabParam) {
            queueMicrotask(() => setActiveTab(tabParam));
        }
    }, [searchParams]);

    useEffect(() => {
        try {
            const storedList = localStorage.getItem("eduSmartStudentsList");
            if (storedList) {
                const parsed = JSON.parse(storedList);
                queueMicrotask(() => {
                    setStudents(parsed);
                    setLoading(false);
                });
            } else {
                const singleStudent = localStorage.getItem("eduSmartStudent");
                if (singleStudent) {
                    const s = JSON.parse(singleStudent);
                    localStorage.setItem("eduSmartStudentsList", JSON.stringify([s]));
                    queueMicrotask(() => {
                        setStudents([s]);
                        setLoading(false);
                    });
                } else {
                    router.push("/");
                }
            }
        } catch {
            router.push("/");
        }
    }, [router]);

    const currentStudent = students[activeStudentIndex];

    useEffect(() => {
        if (currentStudent) {
            const studentId = currentStudent.id || currentStudent.phone || currentStudent.name;
            if (studentId) {
                initPushNotifications(String(studentId), currentStudent.institutionCode).catch(() => {});
            }
        }
    }, [currentStudent]);

    useEffect(() => {
        if (currentStudent?.institutionCode) {
            getInstitution(currentStudent.institutionCode).then(inst => {
                if (inst) setSchoolName(inst.name);
            });
        }
    }, [currentStudent?.institutionCode]);

    // Realtime listener for direct user inbox notifications
    useEffect(() => {
        const studentId = currentStudent?.id || currentStudent?.phone || currentStudent?.name;
        if (!studentId) return;

        const unsubUser = subscribeToUser(String(studentId), (profile) => {
            if (Array.isArray(profile?.notifications)) {
                setUserNotifications(profile.notifications);
            } else {
                setUserNotifications([]);
            }
            if (Array.isArray(profile?.dismissedNotices)) {
                setDismissedNoticeIds(prev => {
                    const merged = Array.from(new Set([...prev, ...profile.dismissedNotices]));
                    try {
                        localStorage.setItem("eduSmartDismissedNotices", JSON.stringify(merged));
                    } catch {}
                    return merged;
                });
            }
        });

        return () => unsubUser();
    }, [currentStudent?.id, currentStudent?.phone, currentStudent?.name]);

    useEffect(() => {
        if (!currentStudent?.institutionCode || !currentStudent?.id) return;

        const unsubStudent = subscribeToStudentData(
            currentStudent.institutionCode,
            currentStudent.batchId || "",
            currentStudent.id,
            {
                onAttendanceUpdate: (date, status) => {
                    setStudents(prev => {
                        const newStudents = [...prev];
                        const target = newStudents[activeStudentIndex];
                        if (target) {
                            const updatedAttendance = { ...(target.attendance || {}) };
                            if (status === "not-marked") {
                                delete updatedAttendance[date];
                            } else {
                                updatedAttendance[date] = status;
                            }
                            newStudents[activeStudentIndex] = { ...target, attendance: updatedAttendance };
                            try {
                                localStorage.setItem("eduSmartStudentsList", JSON.stringify(newStudents));
                            } catch {}
                        }
                        return newStudents;
                    });
                },
                onFullAttendanceRefresh: (attendance) => {
                    setStudents(prev => {
                        const newStudents = [...prev];
                        const target = newStudents[activeStudentIndex];
                        if (target) {
                            newStudents[activeStudentIndex] = { ...target, attendance };
                            try {
                                localStorage.setItem("eduSmartStudentsList", JSON.stringify(newStudents));
                            } catch {}
                        }
                        return newStudents;
                    });
                },
                onFeeUpdate: (fees) => {
                    setStudents(prev => {
                        const newStudents = [...prev];
                        const target = newStudents[activeStudentIndex];
                        if (target) {
                            newStudents[activeStudentIndex] = { ...target, fees };
                            try {
                                localStorage.setItem("eduSmartStudentsList", JSON.stringify(newStudents));
                            } catch {}
                        }
                        return newStudents;
                    });
                },
                onAssignmentsUpdate: (list) => {
                    setAssignments(list.sort((a: any, b: any) => getTimestamp(b.createdAt) - getTimestamp(a.createdAt)));
                },
                onTimetableUpdate: (timetable) => {
                    setStudents(prev => {
                        const newStudents = [...prev];
                        const target = newStudents[activeStudentIndex];
                        if (target) {
                            newStudents[activeStudentIndex] = { ...target, timetable };
                            try {
                                localStorage.setItem("eduSmartStudentsList", JSON.stringify(newStudents));
                            } catch {}
                        }
                        return newStudents;
                    });
                },
                onBatchInfoUpdate: (info) => {
                    setStudents(prev => {
                        const newStudents = [...prev];
                        const target = newStudents[activeStudentIndex];
                        if (target) {
                            newStudents[activeStudentIndex] = { 
                                ...target, 
                                batchName: info.name || target.batchName, 
                                batchTiming: info.timing || target.batchTiming 
                            };
                            try {
                                localStorage.setItem("eduSmartStudentsList", JSON.stringify(newStudents));
                            } catch {}
                        }
                        return newStudents;
                    });
                }
            }
        );

        const unsubNotices = subscribeToNotices(currentStudent.institutionCode, (list) => {
            const sorted = [...list].sort((a: any, b: any) => getTimestamp(b.createdAt) - getTimestamp(a.createdAt));
            setNotices(sorted);
        });

        return () => {
            unsubStudent();
            unsubNotices();
        };
    }, [currentStudent?.institutionCode, currentStudent?.batchId, currentStudent?.id, activeStudentIndex]);

    const studentNotifications = currentStudent?.notifications;
    const allMessages = useMemo(() => {
        const dismissedSet = new Set(dismissedNoticeIds);

        const personalFromBatch = Array.isArray(studentNotifications)
            ? studentNotifications.map((val: any) => ({ ...val, isPersonal: true }))
            : [];

        const personalFromUser = Array.isArray(userNotifications)
            ? userNotifications.map((val: any) => ({ ...val, isPersonal: true }))
            : [];

        const personalMap = new Map();
        [...personalFromBatch, ...personalFromUser].forEach((item: any) => {
            const id = String(item.id || item.createdAt || `${item.date}_${item.text}`);
            if (!dismissedSet.has(id)) {
                personalMap.set(id, { ...item, id });
            }
        });

        const global = (notices || [])
            .filter((n: any) => !dismissedSet.has(String(n.id)))
            .map((n: any) => ({ ...n, id: String(n.id) }));

        return [...Array.from(personalMap.values()), ...global].sort(
            (a: any, b: any) => getTimestamp(b.date || b.createdAt) - getTimestamp(a.date || a.createdAt)
        );
    }, [studentNotifications, userNotifications, notices, dismissedNoticeIds]);

    const clearSeenNotifications = useCallback(async (idsToDelete: string[]) => {
        if (!idsToDelete || idsToDelete.length === 0) return;
        const deleteSet = new Set(idsToDelete.map(String));

        // 1. Update local dismissed notices cache
        setDismissedNoticeIds(prev => {
            const next = Array.from(new Set([...prev, ...idsToDelete]));
            try {
                localStorage.setItem("eduSmartDismissedNotices", JSON.stringify(next));
            } catch {}
            return next;
        });

        // 2. Clear personal notifications from Supabase
        const studentId = currentStudent?.id || currentStudent?.phone || currentStudent?.name;
        if (studentId) {
            await dismissNotices(String(studentId), idsToDelete);
        }

        // 3. Update local state
        setStudents(prev => {
            const next = [...prev];
            if (next[activeStudentIndex]) {
                const existing = Array.isArray(next[activeStudentIndex].notifications) ? next[activeStudentIndex].notifications : [];
                const remaining = existing.filter((n: any) => !deleteSet.has(String(n.id)));
                next[activeStudentIndex] = { ...next[activeStudentIndex], notifications: remaining };
                try {
                    localStorage.setItem("eduSmartStudentsList", JSON.stringify(next));
                } catch {}
            }
            return next;
        });
    }, [currentStudent?.id, currentStudent?.phone, currentStudent?.name, activeStudentIndex]);

    const deleteSingleMessage = (id: string) => {
        clearSeenNotifications([id]);
    };

    // Track seen messages while user is looking at the Inbox (notices)
    useEffect(() => {
        if (activeTab === "notices" && allMessages.length > 0) {
            allMessages.forEach((m: any) => {
                if (m.id) seenInCurrentInboxRef.current.add(String(m.id));
            });
        }
    }, [activeTab, allMessages]);

    // Automatically delete seen notifications from user's mobile once they close the inbox
    useEffect(() => {
        const prevTab = prevTabRef.current;
        prevTabRef.current = activeTab;

        if (prevTab === "notices" && activeTab !== "notices") {
            if (seenInCurrentInboxRef.current.size > 0) {
                const toDelete = Array.from(seenInCurrentInboxRef.current);
                seenInCurrentInboxRef.current.clear();
                clearSeenNotifications(toDelete);
            }
        }
    }, [activeTab, clearSeenNotifications]);

    // Ensure seen notifications are purged if user closes or reloads page while in Inbox
    useEffect(() => {
        const handleUnload = () => {
            if (activeTab === "notices" && seenInCurrentInboxRef.current.size > 0) {
                const toDelete = Array.from(seenInCurrentInboxRef.current);
                try {
                    const stored = JSON.parse(localStorage.getItem("eduSmartDismissedNotices") || "[]");
                    localStorage.setItem("eduSmartDismissedNotices", JSON.stringify(Array.from(new Set([...stored, ...toDelete]))));
                } catch {}
            }
        };
        window.addEventListener("beforeunload", handleUnload);
        window.addEventListener("pagehide", handleUnload);
        return () => {
            window.removeEventListener("beforeunload", handleUnload);
            window.removeEventListener("pagehide", handleUnload);
        };
    }, [activeTab]);


    const handleLogout = () => {
        if (confirm("Logout from all accounts?")) {
            const code = currentStudent?.institutionCode;
            localStorage.removeItem("eduSmartStudentsList");
            localStorage.removeItem("eduSmartStudent");
            window.location.href = `/login?code=${code || ""}`;
        }
    };

    const switchStudent = (index) => {
        setActiveStudentIndex(index);
        setActiveTab("dashboard");
        setShowProfileModal(false);
    };

    const navigateSettings = (view) => {
        setSettingsDirection(view === 'password' ? 'right' : 'left');
        setSettingsView(view);
    };

    const addNewChild = async (e: React.FormEvent) => {
        e.preventDefault();
        setAddError("");
        if (!currentStudent?.institutionCode) return;

        try {
            const validatedData = childSchema.parse({
                name: addForm.name,
                phone: addForm.phone
            });

            const batchesList = await getBatches(currentStudent.institutionCode);
            let found: any = null;

            batchesList.forEach(batch => {
                const list = batch.students || [];
                const match = list.find(s =>
                    s.name.trim().toLowerCase() === validatedData.name.trim().toLowerCase() &&
                    (s.phone || "").trim() === validatedData.phone.trim() 
                );
                if (match) {
                    found = { ...match, batchName: batch.name, batchId: batch.id, institutionCode: currentStudent.institutionCode };
                }
            });

            if (found) {
                if (students.some(s => s.id === found.id)) {
                    setAddError("Student already added to your account."); 
                    return;
                }
                const newList = [...students, found];
                setStudents(newList);
                localStorage.setItem("eduSmartStudentsList", JSON.stringify(newList));
                setActiveStudentIndex(newList.length - 1);
                setShowAddModal(false);
                setAddForm({ name: "", phone: "" });
                toast.success("Child account linked successfully!"); 
            } else {
                setAddError("Student not found in the institute database. Please check exactly how your school typed it.");
            }

        } catch (err) {
            if (err instanceof z.ZodError) {
                const zErr = err as z.ZodError;
                setAddError(zErr.issues?.[0]?.message || "Invalid input");
            } else {
                setAddError("Connection failed.");
            }
        }
    };

    const handlePasswordChange = async () => {
        try {
            if (!passForm.current || !passForm.new || !passForm.confirm) {
                return toast.error("All fields are required.");
            }
            if (passForm.new !== passForm.confirm) {
                return toast.error("New passwords do not match.");
            }
            if (passForm.new.length < 6) {
                return toast.error("New password must be at least 6 characters.");
            }

            if (!currentStudent?.institutionCode || !currentStudent?.id) {
                return toast.error("Missing student session data.");
            }

            const res = await fetch("/api/auth/student-change-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    institutionCode: currentStudent.institutionCode,
                    studentId: currentStudent.id,
                    currentPassword: passForm.current,
                    newPassword: passForm.new,
                }),
            });

            const data = await res.json();
            if (!data.success) {
                return toast.error(data.message || "Failed to update password.");
            }

            const updatedCurrent = { ...currentStudent, hasPassword: true };
            delete (updatedCurrent as any).password;
            setStudents(prev => {
                const newStudents = [...prev];
                newStudents[activeStudentIndex] = updatedCurrent;
                localStorage.setItem("eduSmartStudentsList", JSON.stringify(newStudents));
                return newStudents;
            });

            toast.success("Password changed successfully!");
            setPassForm({ current: "", new: "", confirm: "" });
            navigateSettings("main");
        } catch (err) {
            console.error("Password update error:", err);
            toast.error("Failed to update password.");
        }
    };

    const stats = useMemo(() => {
        if (!currentStudent) return { attPercent: 0, feePaid: 0, streak: 0, monthlyData: [], monthLabels: [], attTotal: 0, attPresent: 0, attAbsent: 0 };

        const allAttendanceValues = Object.values(currentStudent.attendance || {});
        const validDays = allAttendanceValues.filter(v => v === "present" || v === "absent");
        const attTotal = validDays.length;
        const attPresent = validDays.filter(v => v === "present").length;
        const attAbsent = validDays.filter(v => v === "absent").length;
        const attPercent = attTotal ? Math.round((attPresent / attTotal) * 100) : 0;

        const currentYear = new Date().getFullYear();
        const feePaid = Object.values(currentStudent.fees?.[currentYear] || {}).filter(v => v === "paid").length;

        const monthlyData = [];
        const monthLabels = [];

        for (let i = 5; i >= 0; i--) {
            const d = new Date();
            d.setMonth(d.getMonth() - i);
            monthLabels.push(d.toLocaleString('default', { month: 'short' }));

            const daysInMonth = Object.entries(currentStudent.attendance || {}).filter(([k, v]) => {
                const kDate = new Date(k);
                return kDate.getMonth() === d.getMonth() && kDate.getFullYear() === d.getFullYear() && (v === 'present' || v === 'absent');
            });

            const p = daysInMonth.filter(([, v]) => v === 'present').length;
            const t = daysInMonth.length;
            monthlyData.push(t ? Math.round((p / t) * 100) : 0);
        }

        return { attPercent, feePaid, monthlyData, monthLabels, attTotal, attPresent, attAbsent };
    }, [currentStudent]);

    // NEW: Dynamic stats for exactly what is showing on the calendar
    const currentMonthStats = useMemo(() => {
        if (!currentStudent) return { total: 0, present: 0, absent: 0, percent: 0 };
        
        const year = viewDate.getFullYear();
        const month = viewDate.getMonth();

        const daysInMonth = Object.entries(currentStudent.attendance || {}).filter(([k, v]) => {
            const kDate = new Date(k);
            return kDate.getMonth() === month && kDate.getFullYear() === year && (v === 'present' || v === 'absent');
        });

        const total = daysInMonth.length;
        const present = daysInMonth.filter(([, v]) => v === 'present').length;
        const absent = daysInMonth.filter(([, v]) => v === 'absent').length;
        const percent = total ? Math.round((present / total) * 100) : 0;

        return { total, present, absent, percent };
    }, [currentStudent, viewDate]);

    if (!mounted || loading) return (
        <div className="app-shell min-h-screen p-4 space-y-4 select-none relative overflow-hidden">
            <div className="flex justify-between items-center relative z-10"><div className="flex items-center gap-3"><Skeleton className="w-10 h-10 rounded-full" /><div className="space-y-1"><Skeleton className="w-24 h-4" /><Skeleton className="w-16 h-3" /></div></div><Skeleton className="w-8 h-8 rounded-full" /></div>
            <Skeleton className="w-full h-40 rounded-[1.5rem] relative z-10" />
            <div className="grid grid-cols-2 gap-3 relative z-10"><Skeleton className="h-28 rounded-[1.5rem]" /><Skeleton className="h-28 rounded-[1.5rem]" /></div>
        </div>
    );

    // --- REFINED UI ITEMS ---
    const navItems = [
        { id: 'dashboard', icon: LayoutDashboard, label: 'Home' },
        { id: 'assignments', icon: BookOpen, label: 'Homework', desc: 'View and manage your assignments', color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-500/10' },
        { id: 'attendance', icon: CheckCircle, label: 'Attendance', desc: 'Check your attendance and records', color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-500/10' },
        { id: 'fees', icon: IndianRupee, label: 'Fees', desc: 'View fee structure and payments', color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-500/10' },
        { id: 'notices', icon: Bell, label: 'Inbox', desc: 'Messages and announcements', color: 'text-cyan-500', bg: 'bg-cyan-50 dark:bg-cyan-500/10' },
        { id: 'analytics', icon: PieChart, label: 'Stats', desc: 'View your academic performance', color: 'text-pink-500', bg: 'bg-pink-50 dark:bg-pink-500/10' },
        { id: 'timing', icon: Clock, label: 'Time', desc: 'Manage your schedule and deadlines', color: 'text-yellow-500', bg: 'bg-yellow-50 dark:bg-yellow-500/10' },
        { id: 'settings', icon: Settings, label: 'Settings', desc: 'Customize preferences and account', color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-500/10' },
    ];

    return (
        <div className="flex min-h-screen font-sans transition-colors duration-300 select-none text-slate-900 dark:text-zinc-100 relative overflow-hidden">
            
            {/* Ambient Glowing Orbs */}
            <div className="fixed inset-0 z-0 pointer-events-none hidden md:block">
                <div className="absolute top-[-10%] left-[-10%] w-[40rem] h-[40rem] bg-blue-500/10 dark:bg-blue-500/5 rounded-full blur-[140px] mix-blend-screen"></div>
                <div className="absolute bottom-[-10%] right-[-10%] w-[40rem] h-[40rem] bg-purple-500/10 dark:bg-purple-500/5 rounded-full blur-[140px] mix-blend-screen"></div>
            </div>

            {/* Desktop Sidebar (Cleaner layout with items moved to settings) */}
            <aside className="hidden md:flex flex-col w-72 fixed h-full glass-panel z-30 p-5 border-r border-slate-200/50 dark:border-white/5 bg-white/40 dark:bg-[#06080f]/80 backdrop-blur-2xl">
                <div className="p-4 mb-6">
                    <h1 className="text-xl font-black text-slate-950 dark:text-white tracking-tighter flex items-center gap-2">
                        {schoolName}
                    </h1>
                </div>
                <div className="flex-1 space-y-2">
                    {navItems.map(item => {
                        const Icon = item.icon;
                        return (
                            <button
                                key={item.id}
                                onClick={() => {
                                    if (item.id === 'settings') {
                                        setShowSettingsModal(true);
                                        setSettingsView("main");
                                    } else {
                                        setActiveTab(item.id);
                                    }
                                }}
                                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-colors duration-200 font-bold text-sm border ${activeTab === item.id && item.id !== 'settings' ? 'bg-white shadow-sm border-slate-200 text-blue-600 dark:bg-white/10 dark:border-white/10 dark:text-white' : 'border-transparent text-slate-600 hover:bg-white/60 hover:text-slate-950 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-200'}`}
                            >
                                {item.id === 'dashboard' ? <Home size={18} /> : <Icon size={18} />}
                                {item.label}
                                {item.id === 'notices' && allMessages.length > 0 && (
                                    <span className="ml-auto bg-cyan-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full">
                                        {allMessages.length}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </aside>

            {/* Main Content Area */}
            <main className="flex-1 md:ml-72 relative z-10 flex flex-col min-h-screen overflow-x-hidden pt-4 md:pt-10">
                
                {/* Tab Content Wrapper */}
                <div className="px-4 md:px-10 pb-12 max-w-6xl mx-auto pt-2 md:pt-0 w-full flex-1">
                    
                    {/* Compact Mobile Back Header for Sub-tabs */}
                    {activeTab !== 'dashboard' && (
                        <div className="md:hidden flex items-center gap-3 mb-6">
                             <motion.button whileTap={{ scale: 0.95 }} onClick={() => setActiveTab('dashboard')} className="touch-target rounded-xl bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/5 flex items-center justify-center shadow-sm">
                                 <ChevronLeft size={20} className="text-slate-700 dark:text-zinc-200" />
                             </motion.button>
                             <h1 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">{navItems.find(n => n.id === activeTab)?.label}</h1>
                        </div>
                    )}

                    <AnimatePresence mode="wait">

                        {activeTab === 'dashboard' && (
                            <motion.div key="dash" variants={pageVariants} initial="hidden" animate="visible" exit="exit" className="space-y-3 md:space-y-5">

                                {/* Beautiful Welcome Banner */}
                                <div className="relative overflow-hidden rounded-[1.5rem] md:rounded-[2rem] bg-gradient-to-br from-[#f0f4ff] to-[#e0e7ff] dark:from-[#1e293b] dark:to-[#0f172a] p-5 md:p-8 flex items-center justify-between border border-blue-200/40 dark:border-white/5 shadow-sm">
                                    <div className="relative z-10">
                                        <h2 className="text-lg md:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2 mb-1">
                                            Welcome, {currentStudent?.name?.split(' ')[0] || "Student"}! 👋
                                        </h2>
                                        <p className="text-xs md:text-base text-slate-600 dark:text-slate-400 font-medium">
                                            Let&apos;s make today productive.
                                        </p>
                                    </div>
                                    <div className="relative z-10 w-16 h-16 md:w-28 md:h-28 hidden sm:flex items-center justify-center right-2 md:right-4">
                                        <div className="absolute inset-0 bg-blue-400/20 dark:bg-blue-500/20 rounded-full blur-2xl"></div>
                                        <span className="text-5xl md:text-7xl drop-shadow-2xl">📚</span>
                                    </div>
                                </div>

                                {/* Scaled down clean UI Grid */}
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 md:gap-5 mt-2">
                                    {navItems.filter(item => item.id !== 'dashboard' && item.id !== 'settings').map((item, i) => {
                                        const Icon = item.icon;
                                        return (
                                            <motion.button
                                                key={item.id}
                                                whileTap={{ scale: 0.96 }}
                                                initial={{ opacity: 0, y: 14, scale: 0.98 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                transition={{ ...fastSpringConfig, delay: Math.min(i * 0.02, 0.08) }}
                                                onClick={() => setActiveTab(item.id)}
                                                className="bg-white dark:bg-[#0b1120] border border-slate-100 dark:border-white/5 p-4 md:p-6 rounded-[1.5rem] md:rounded-[2rem] flex flex-col items-start justify-between text-left shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-none hover:shadow-lg transition-all aspect-square sm:aspect-auto sm:h-48 relative group"
                                            >
                                                <div className={`w-10 h-10 md:w-14 md:h-14 rounded-full flex items-center justify-center mb-3 shrink-0 ${item.bg}`}>
                                                    <Icon className={item.color} size={20} strokeWidth={2.5} />
                                                </div>
                                                {item.id === 'notices' && allMessages.length > 0 && (
                                                    <span className="absolute top-4 right-4 bg-cyan-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-sm">
                                                        {allMessages.length}
                                                    </span>
                                                )}
                                                <div className="mt-auto pr-2 sm:pr-6">
                                                    <span className="font-bold text-sm md:text-lg text-slate-900 dark:text-white block mb-0.5">{item.label}</span>
                                                    <span className="text-[10px] md:text-sm text-slate-500 dark:text-slate-400 leading-snug hidden sm:block line-clamp-2">{item.desc}</span>
                                                </div>
                                                <div className="absolute bottom-4 right-4 md:bottom-5 md:right-5 w-6 h-6 md:w-8 md:h-8 rounded-full bg-slate-50 dark:bg-[#151f32] flex items-center justify-center text-slate-400 group-hover:text-current transition-colors">
                                                    <ChevronRight size={14} className={item.color} />
                                                </div>
                                            </motion.button>
                                        );
                                    })}
                                </div>

                                {/* Full Width Settings Card */}
                                {navItems.filter(item => item.id === 'settings').map(item => {
                                    const Icon = item.icon;
                                    return (
                                        <motion.button
                                            key={item.id}
                                            whileTap={{ scale: 0.98 }}
                                            initial={{ opacity: 0, y: 14 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ ...fastSpringConfig, delay: 0.15 }}
                                            onClick={() => { setShowSettingsModal(true); setSettingsView("main"); }}
                                            className="w-full bg-white dark:bg-[#0b1120] border border-slate-100 dark:border-white/5 p-4 md:p-6 rounded-[1.5rem] md:rounded-[2rem] flex items-center gap-4 md:gap-5 text-left shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-none hover:shadow-lg transition-all relative group"
                                        >
                                            <div className={`w-10 h-10 md:w-14 md:h-14 rounded-full flex items-center justify-center shrink-0 ${item.bg}`}>
                                                <Icon className={item.color} size={20} strokeWidth={2.5} />
                                            </div>
                                            <div className="flex-1 pr-10">
                                                <span className="font-bold text-sm md:text-lg text-slate-900 dark:text-white block mb-0.5">{item.label}</span>
                                                <span className="text-xs md:text-sm text-slate-500 dark:text-slate-400 leading-snug line-clamp-1">{item.desc}</span>
                                            </div>
                                            <div className="absolute right-4 md:right-5 w-6 h-6 md:w-8 md:h-8 rounded-full bg-slate-50 dark:bg-[#151f32] flex items-center justify-center text-slate-400 group-hover:text-current transition-colors">
                                                <ChevronRight size={14} className={item.color} />
                                            </div>
                                        </motion.button>
                                    );
                                })}
                            </motion.div>
                        )}

                        {activeTab === 'assignments' && (
                            <motion.div key="assignments" variants={pageVariants} initial="hidden" animate="visible" exit="exit" className="space-y-3">
                                {assignments.length > 0 ? assignments.map((task, i) => (
                                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...springConfig, delay: Math.min(i * 0.02, 0.08) }} key={task.id}
                                        className="bg-white dark:bg-[#0b1120] border border-slate-100 dark:border-white/5 shadow-sm p-4 sm:p-6 rounded-xl sm:rounded-[1.5rem] flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 transition-colors">
                                        <div>
                                            <h3 className="text-base sm:text-xl font-bold text-slate-950 dark:text-white">{task.title}</h3>
                                            {task.description && <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 mt-1 sm:mt-2 leading-relaxed">{task.description}</p>}
                                        </div>
                                        <div className="shrink-0 sm:text-right flex flex-row sm:flex-col justify-between items-center sm:items-end mt-2 sm:mt-0">
                                            <span className="text-[10px] uppercase font-bold bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400 px-2.5 py-1 rounded-lg border border-blue-100 dark:border-blue-500/20">
                                                Homework
                                            </span>
                                            <div className="text-[11px] sm:text-xs font-bold text-slate-500 dark:text-zinc-500 sm:mt-2">
                                                {new Date(task.createdAt).toLocaleDateString()}
                                            </div>
                                        </div>
                                    </motion.div>
                                )) : (
                                    <div className="text-center py-20 sm:py-32 border-2 border-dashed border-slate-300/70 dark:border-white/10 rounded-2xl sm:rounded-[2.5rem] bg-white/40 dark:bg-white/[0.02] backdrop-blur-sm">
                                        <BookOpen size={48} className="mx-auto mb-4 text-slate-300 dark:text-white/20" />
                                        <p className="text-slate-500 dark:text-zinc-400 font-bold text-sm sm:text-lg">No homework assigned yet!</p>
                                    </div>
                                )}
                            </motion.div>
                        )}

                        {activeTab === 'attendance' && (
                            <motion.div key="att" variants={pageVariants} initial="hidden" animate="visible" exit="exit" className="space-y-4 md:space-y-6">
                                
                                {/* --- UPDATED DYNAMIC ATTENDANCE SUMMARY CARD --- */}
                                <div className="bg-white dark:bg-[#0b1120] border border-slate-100 dark:border-white/5 shadow-sm p-5 md:p-8 rounded-[1.5rem] md:rounded-[2.5rem] flex flex-col gap-6">
                                    <div className="flex flex-col md:flex-row justify-between md:items-end gap-4">
                                        <div>
                                            <h3 className="text-lg md:text-2xl font-black text-slate-900 dark:text-white capitalize">
                                                {viewDate.toLocaleString('default', { month: 'long', year: 'numeric' })} Summary
                                            </h3>
                                            <p className="text-xs md:text-sm font-medium text-slate-500 dark:text-zinc-400 mt-1">Your attendance record for this month.</p>
                                        </div>
                                        <div className="flex gap-4 md:gap-6">
                                            <div className="flex flex-col items-end">
                                                <span className="text-[10px] md:text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Total Days</span>
                                                <span className="text-xl md:text-2xl font-black text-slate-700 dark:text-slate-300">{currentMonthStats.total}</span>
                                            </div>
                                            <div className="flex flex-col items-end">
                                                <span className="text-[10px] md:text-xs font-black text-emerald-500 uppercase tracking-widest mb-1">Present</span>
                                                <span className="text-xl md:text-2xl font-black text-emerald-600 dark:text-emerald-400">{currentMonthStats.present}</span>
                                            </div>
                                            <div className="flex flex-col items-end">
                                                <span className="text-[10px] md:text-xs font-black text-rose-500 uppercase tracking-widest mb-1">Absent</span>
                                                <span className="text-xl md:text-2xl font-black text-rose-600 dark:text-rose-400">{currentMonthStats.absent}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-4">
                                        <div className="flex-1 bg-slate-100 dark:bg-white/5 rounded-full h-3 md:h-4 overflow-hidden relative">
                                            <motion.div 
                                                initial={{ width: 0 }} 
                                                animate={{ width: `${currentMonthStats.percent}%` }} 
                                                transition={{ duration: 1.2, ease: "easeOut" }}
                                                className={`absolute left-0 top-0 bottom-0 rounded-full ${currentMonthStats.percent >= 75 ? 'bg-emerald-500' : currentMonthStats.percent >= 50 ? 'bg-yellow-500' : 'bg-rose-500'}`}
                                            />
                                        </div>
                                        <span className={`text-xl md:text-2xl font-black tracking-tight ${currentMonthStats.percent >= 75 ? 'text-emerald-500' : currentMonthStats.percent >= 50 ? 'text-yellow-500' : 'text-rose-500'}`}>
                                            {currentMonthStats.percent}%
                                        </span>
                                    </div>
                                </div>

                                {/* --- EXISTING CALENDAR --- */}
                                <div className="bg-white dark:bg-[#0b1120] border border-slate-100 dark:border-white/5 shadow-sm p-5 md:p-8 rounded-[1.5rem] md:rounded-[2.5rem]">
                                    <div className="flex justify-between items-center mb-5 md:mb-10">
                                        <h3 className="font-black text-lg md:text-2xl text-slate-900 dark:text-white tracking-tight">{viewDate.toLocaleString('default', { month: 'long', year: 'numeric' })}</h3>
                                        <div className="flex gap-2 md:gap-3">
                                            <motion.button whileTap={{ scale: 0.9 }} onClick={() => setViewDate(new Date(viewDate.setMonth(viewDate.getMonth() - 1)))} className="p-2.5 md:p-3 bg-slate-50 text-slate-600 border border-slate-200 dark:bg-white/5 dark:border-white/10 dark:text-white rounded-full hover:bg-slate-100 dark:hover:bg-white/10 transition"><ChevronLeft size={18} /></motion.button>
                                            <motion.button whileTap={{ scale: 0.9 }} onClick={() => setViewDate(new Date(viewDate.setMonth(viewDate.getMonth() + 1)))} className="p-2.5 md:p-3 bg-slate-50 text-slate-600 border border-slate-200 dark:bg-white/5 dark:border-white/10 dark:text-white rounded-full hover:bg-slate-100 dark:hover:bg-white/10 transition"><ChevronRight size={18} /></motion.button>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-7 gap-y-5 md:gap-y-8 text-center">
                                        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i} className="text-[10px] md:text-sm font-black text-emerald-500 uppercase">{d}</span>)}
                                        {Array.from({ length: new Date(viewDate.getFullYear(), viewDate.getMonth(), 1).getDay() }).map((_, i) => <div key={`e-${i}`} />)}
                                        {Array.from({ length: new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate() }).map((_, i) => {
                                            const day = i + 1;
                                            const y = viewDate.getFullYear();
                                            const m = String(viewDate.getMonth() + 1).padStart(2, '0');
                                            const dStr = String(day).padStart(2, '0');
                                            const status = currentStudent.attendance?.[`${y}-${m}-${dStr}`];
                                            return (
                                                <div key={day} className="flex flex-col items-center gap-1.5 md:gap-2">
                                                    <span className={`text-xs md:text-base font-bold ${status ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-zinc-500'}`}>{day}</span>
                                                    {status === 'present' && <motion.div initial={{ scale: 0 }} animate={{ scale: 1, transition: fastSpringConfig }} className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.8)]" />}
                                                    {status === 'absent' && <motion.div initial={{ scale: 0 }} animate={{ scale: 1, transition: fastSpringConfig }} className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.8)]" />}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {activeTab === 'fees' && (
                            <motion.div key="fees" variants={pageVariants} initial="hidden" animate="visible" exit="exit">
                                <div className="bg-white dark:bg-[#0b1120] border border-slate-100 dark:border-white/5 shadow-sm rounded-[1.5rem] md:rounded-[2.5rem] overflow-hidden">
                                    <div className="p-5 md:p-8 border-b border-slate-100 dark:border-white/5 bg-slate-50 dark:bg-white/[0.02]">
                                        <h2 className="text-lg md:text-2xl font-black text-slate-900 dark:text-white tracking-tight">Academic Fee {new Date().getFullYear()}</h2>
                                    </div>
                                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-5 p-4 md:p-8">
                                        {["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].map((m, i) => {
                                            const status = currentStudent.fees?.[new Date().getFullYear()]?.[m] || "pending";
                                            return (
                                                <motion.div
                                                    initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ ...springConfig, delay: i * 0.04 }}
                                                    key={m} className={`p-3 md:p-5 rounded-xl md:rounded-2xl border flex flex-col xl:flex-row justify-between items-start xl:items-center gap-2 xl:gap-0 ${status === 'paid' ? 'bg-slate-50 border-slate-200 dark:bg-white/5 dark:border-white/10' : 'bg-white border-slate-100 dark:bg-[#06080f] dark:border-white/5'}`}
                                                >
                                                    <div className="flex items-center gap-2 md:gap-4">
                                                        <div className={`w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center text-[10px] md:text-xs font-black uppercase ${status === 'paid' ? 'bg-slate-200 text-slate-800 dark:bg-zinc-700 dark:text-white' : 'bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-zinc-400'}`}>{m.substring(0, 3)}</div>
                                                        <span className="capitalize font-bold text-sm md:text-base text-slate-900 dark:text-zinc-100">{m}</span>
                                                    </div>
                                                    {status === 'paid' ? <CheckCircle size={18} className="text-emerald-500 self-end xl:self-auto" /> : <div className="text-[10px] md:text-[11px] bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-zinc-400 px-2.5 py-1 md:px-3 md:py-1.5 rounded-full font-bold uppercase border border-slate-200 dark:border-white/5 self-end xl:self-auto">Due</div>}
                                                </motion.div>
                                            )
                                        })}
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {activeTab === 'notices' && (
                            <motion.div key="notices" variants={pageVariants} initial="hidden" animate="visible" exit="exit" className="space-y-3 md:space-y-4">
                                {allMessages.length > 0 ? allMessages.map((msg, i) => (
                                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ ...springConfig, delay: i * 0.05 }} key={msg.id}
                                        className={`p-4 md:p-6 rounded-xl md:rounded-[1.5rem] border shadow-sm flex items-start justify-between gap-3 md:gap-5 ${msg.type === 'alert' ? 'bg-red-50 border-red-100 dark:bg-red-500/10 dark:border-red-500/30' : 'bg-white border-slate-100 dark:bg-[#0b1120] dark:border-white/5'}`}
                                    >
                                        <div className="flex gap-3 md:gap-5 items-start flex-1 min-w-0">
                                            <div className={`shrink-0 w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center ${msg.type === 'alert' ? 'bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-400' : 'bg-cyan-50 text-cyan-600 dark:bg-cyan-500/20 dark:text-cyan-400'}`}>
                                                {msg.type === 'alert' ? <AlertCircle size={20} /> : <Bell size={20} />}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                {msg.title && (
                                                    <h4 className="text-sm md:text-base font-black text-slate-900 dark:text-white mb-0.5 truncate">{msg.title}</h4>
                                                )}
                                                <p className={`text-sm md:text-base font-bold md:font-medium leading-relaxed break-words ${msg.type === 'alert' ? 'text-red-800 dark:text-red-100' : 'text-slate-800 dark:text-zinc-100'}`}>{msg.text || msg.body}</p>
                                                <p className={`text-[10px] md:text-xs font-bold mt-1 md:mt-2 ${msg.type === 'alert' ? 'text-red-500 dark:text-red-400' : 'text-slate-500 dark:text-zinc-400'}`}>{new Date(msg.date || msg.createdAt).toLocaleDateString()}</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => deleteSingleMessage(msg.id)}
                                            className="text-slate-400 hover:text-red-500 dark:text-zinc-500 dark:hover:text-red-400 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 transition shrink-0"
                                            title="Delete notification"
                                            aria-label="Delete notification"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </motion.div>
                                )) : <div className="text-center py-20 sm:py-32 opacity-60"><Bell size={48} className="mx-auto mb-4 text-slate-300 dark:text-white/20" /><p className="text-slate-500 dark:text-zinc-400 font-bold text-sm sm:text-lg">All caught up!</p></div>}
                            </motion.div>
                        )}

                        {activeTab === 'analytics' && (
                            <motion.div key="analytics" variants={pageVariants} initial="hidden" animate="visible" exit="exit" className="space-y-4 md:space-y-6">

                                <div className="bg-gradient-to-br from-slate-900 to-black dark:from-zinc-800/80 dark:to-black/80 text-white p-6 md:p-10 rounded-[1.5rem] md:rounded-[2.5rem] shadow-xl relative overflow-hidden border border-slate-800 dark:border-white/10">
                                    <div className="absolute top-[-20%] right-[-10%] w-48 h-48 md:w-64 md:h-64 bg-white/10 rounded-full blur-[60px] mix-blend-overlay"></div>
                                    <div className="relative z-10">
                                        <div className="flex items-center gap-2 mb-2 md:mb-3 opacity-90">
                                            <TrendingUp size={16} className="md:w-5 md:h-5" />
                                            <span className="text-xs md:text-sm font-black uppercase tracking-widest">Overall Performance</span>
                                        </div>
                                        <div className="text-5xl md:text-8xl font-black tracking-tighter drop-shadow-lg">
                                            {currentStudent.performance || 0}<span className="text-2xl md:text-3xl text-white/60">%</span>
                                        </div>
                                        <p className="text-xs md:text-base font-medium text-slate-400 dark:text-zinc-400 mt-2 md:mt-4 max-w-sm">Average based on all recorded test scores throughout the session.</p>
                                    </div>
                                </div>

                                <div className="bg-white dark:bg-[#0b1120] border border-slate-100 dark:border-white/5 shadow-sm p-5 md:p-8 rounded-[1.5rem] md:rounded-[2.5rem]">
                                    <div className="mb-6 md:mb-8">
                                        <p className="text-[10px] md:text-xs font-black text-rose-500 uppercase tracking-widest">Test History</p>
                                        <h3 className="text-lg md:text-2xl font-black text-slate-900 dark:text-white mt-1">Performance Over Time</h3>
                                    </div>

                                    <div className="h-56 md:h-72 w-full">
                                        {currentStudent.performanceHistory && currentStudent.performanceHistory.length > 0 ? (
                                            <ResponsiveContainer width="100%" height="100%">
                                                <LineChart data={(currentStudent.performanceHistory || []).map((t: any) => ({
                                                    ...t,
                                                    name: t.testName || t.name || "Test",
                                                    score: Number(t.score || 0)
                                                }))}>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(150,150,150,0.1)" vertical={false} />
                                                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                                                    <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} domain={[0, 100]} />
                                                    <Tooltip
                                                        contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(16px)', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff', boxShadow: '0 8px 32px rgba(0,0,0,0.2)', fontSize: '12px' }}
                                                        itemStyle={{ color: '#f43f5e', fontWeight: '900' }}
                                                    />
                                                    <Line type="monotone" dataKey="score" stroke="#f43f5e" strokeWidth={4} dot={{ r: 4, fill: '#fff', stroke: '#f43f5e', strokeWidth: 2 }} activeDot={{ r: 7, fill: '#f43f5e' }} />
                                                </LineChart>
                                            </ResponsiveContainer>
                                        ) : (
                                            <div className="h-full flex items-center justify-center text-slate-400 dark:text-zinc-500 text-xs md:text-sm font-bold border-2 border-dashed border-slate-200 dark:border-white/10 rounded-2xl md:rounded-[2rem] bg-slate-50 dark:bg-white/[0.02]">
                                                No test scores recorded yet.
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3 md:gap-6">
                                    <div className="bg-white dark:bg-[#0b1120] border border-slate-100 dark:border-white/5 shadow-sm p-5 md:p-8 rounded-[1.5rem] md:rounded-[2rem] flex flex-col justify-between h-32 md:h-48">
                                        <div className="w-8 h-8 md:w-12 md:h-12 rounded-lg md:rounded-[1rem] bg-emerald-50 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400 flex items-center justify-center border border-emerald-100 dark:border-emerald-500/20"><CheckCircle size={18} className="md:w-6 md:h-6" /></div>
                                        <div>
                                            <div className="text-3xl md:text-5xl font-black tracking-tight text-slate-900 dark:text-white">{stats.attPercent}<span className="text-base md:text-2xl text-slate-400 dark:text-zinc-500 ml-1">%</span></div>
                                            <div className="text-[10px] md:text-xs font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mt-1 md:mt-2">Attendance</div>
                                        </div>
                                    </div>
                                    <div className="bg-white dark:bg-[#0b1120] border border-slate-100 dark:border-white/5 shadow-sm p-5 md:p-8 rounded-[1.5rem] md:rounded-[2rem] flex flex-col justify-between h-32 md:h-48">
                                        <div className="w-8 h-8 md:w-12 md:h-12 rounded-lg md:rounded-[1rem] bg-slate-100 text-slate-600 dark:bg-zinc-500/20 dark:text-zinc-300 flex items-center justify-center border border-slate-200 dark:border-zinc-500/20"><IndianRupee size={18} className="md:w-6 md:h-6" /></div>
                                        <div>
                                            <div className="text-3xl md:text-5xl font-black tracking-tight text-slate-900 dark:text-white">{stats.feePaid}</div>
                                            <div className="text-[10px] md:text-xs font-black text-slate-500 dark:text-zinc-400 uppercase tracking-widest mt-1 md:mt-2">Months Paid</div>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {activeTab === 'timing' && (
                            <motion.div key="timing" variants={pageVariants} initial="hidden" animate="visible" exit="exit" className="flex flex-col items-center justify-center min-h-[50vh] py-10">
                                <div className="relative">
                                    <div className="absolute inset-0 bg-yellow-500/20 blur-2xl md:blur-3xl rounded-full"></div>
                                    <div className="w-20 h-20 md:w-28 md:h-28 bg-white dark:bg-[#0b1120] border border-slate-100 dark:border-white/10 text-yellow-500 rounded-full flex items-center justify-center mb-6 md:mb-8 shadow-lg relative z-10"><Clock size={36} className="md:w-12 md:h-12" /></div>
                                </div>
                                <h2 className="text-2xl md:text-3xl font-black mb-1 md:mb-2 text-slate-900 dark:text-white">Class Schedule</h2>
                                <p className="text-slate-500 dark:text-zinc-400 font-medium mb-8 md:mb-10 text-sm md:text-lg">{currentStudent.batchName} Batch</p>
                                <div className="flex items-center gap-2 md:gap-4">
                                    <div className="bg-white dark:bg-[#0b1120] border border-slate-100 dark:border-white/5 p-4 md:p-6 rounded-2xl md:rounded-3xl text-center w-32 md:w-40 shadow-sm">
                                        <div className="text-[10px] md:text-xs text-yellow-500 uppercase font-black mb-2 md:mb-3 tracking-widest">Start Time</div>
                                        <div className="text-lg md:text-2xl font-black text-slate-900 dark:text-white">{currentStudent.batchTiming?.start ? new Date(`1970-01-01T${currentStudent.batchTiming.start}`).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "--:--"}</div>
                                    </div>
                                    <div className="h-1 w-4 md:h-1.5 md:w-6 bg-slate-200 dark:bg-white/20 rounded-full"></div>
                                    <div className="bg-white dark:bg-[#0b1120] border border-slate-100 dark:border-white/5 p-4 md:p-6 rounded-2xl md:rounded-3xl text-center w-32 md:w-40 shadow-sm">
                                        <div className="text-[10px] md:text-xs text-yellow-500 uppercase font-black mb-2 md:mb-3 tracking-widest">End Time</div>
                                        <div className="text-lg md:text-2xl font-black text-slate-900 dark:text-white">{currentStudent.batchTiming?.end ? new Date(`1970-01-01T${currentStudent.batchTiming.end}`).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "--:--"}</div>
                                    </div>
                                </div>

                                {currentStudent.timetable && currentStudent.timetable.length > 0 && (
                                    <div className="w-full max-w-2xl mt-10">
                                        <h3 className="text-xs font-black text-slate-500 dark:text-zinc-400 uppercase tracking-widest mb-4 text-center sm:text-left">
                                            Weekly Subject Timetable
                                        </h3>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            {currentStudent.timetable.map((slot: any, idx: number) => (
                                                <div 
                                                    key={slot.id || idx}
                                                    className="bg-white dark:bg-[#0b1120] border border-slate-100 dark:border-white/5 p-4 rounded-2xl shadow-sm flex items-center justify-between"
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold text-xs uppercase">
                                                            {(slot.day || "Day").slice(0, 3)}
                                                        </div>
                                                        <div>
                                                            <div className="font-bold text-sm text-slate-900 dark:text-white">{slot.subject}</div>
                                                            <div className="text-xs text-slate-500 dark:text-zinc-400">
                                                                {slot.startTime && slot.endTime ? `${slot.startTime} - ${slot.endTime}` : (slot.time || "Regular")}
                                                                {slot.room ? ` • ${slot.room}` : ""}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    {slot.teacher && (
                                                        <span className="text-[10px] font-bold px-2 py-1 bg-slate-50 dark:bg-white/5 rounded-lg text-slate-600 dark:text-zinc-400">
                                                            {slot.teacher}
                                                        </span>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </main>

            {/* --- MODALS --- */}
            <AnimatePresence>
                {showProfileModal && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.15 } }} exit={{ opacity: 0, transition: { duration: 0.12 } }} className="fixed inset-0 z-[100] bg-slate-950/60 dark:bg-black/75 backdrop-blur-[2px] sm:backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
                        <motion.div initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 24, scale: 0.98 }} transition={{ duration: 0.18, ease: "easeOut" }} className="gpu-animated bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 w-full sm:w-[28rem] rounded-t-[2.5rem] sm:rounded-[2.5rem] p-6 md:p-8 shadow-2xl">
                            <div className="flex justify-between items-center mb-8">
                                <h3 className="text-xl md:text-2xl font-black tracking-tight text-slate-950 dark:text-white">Your Accounts</h3>
                                <button onClick={() => setShowProfileModal(false)} className="touch-target bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl text-slate-600 dark:text-zinc-300 transition flex items-center justify-center"><X size={20} /></button>
                            </div>
                            <div className="space-y-4">
                                {students.map((s, idx) => (
                                    <motion.button whileTap={{ scale: 0.98 }} key={idx} onClick={() => switchStudent(idx)} className={`w-full flex items-center gap-4 p-4 rounded-2xl border transition-colors ${idx === activeStudentIndex ? 'bg-blue-50 border-blue-200 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-white' : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700 dark:border-white/10 dark:bg-[#06080f] dark:hover:bg-white/5 dark:text-zinc-300'}`}>
                                        <div className="w-11 h-11 rounded-full bg-blue-100 dark:bg-white/10 flex items-center justify-center font-black text-blue-600 dark:text-white">{s.name.charAt(0)}</div>
                                        <span className="font-bold flex-1 text-left text-base md:text-lg">{s.name}</span>
                                        {idx === activeStudentIndex && <CheckCircle size={22} className="text-blue-600 dark:text-white" />}
                                    </motion.button>
                                ))}
                                <motion.button whileTap={{ scale: 0.98 }} onClick={() => { setShowProfileModal(false); setShowAddModal(true); setAddError(""); }} className="w-full flex items-center gap-4 p-4 rounded-2xl border-2 border-dashed border-slate-300 dark:border-white/20 text-slate-600 dark:text-zinc-300 font-bold hover:bg-slate-50 dark:hover:bg-white/5 transition mt-4">
                                    <div className="w-11 h-11 rounded-full bg-slate-100 dark:bg-white/10 flex items-center justify-center"><Plus size={20} /></div>
                                    Add Another Child
                                </motion.button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {showSettingsModal && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.15 } }} exit={{ opacity: 0, transition: { duration: 0.12 } }} className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-black/75 backdrop-blur-[2px] sm:backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
                        <motion.div initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 24, scale: 0.98 }} transition={{ duration: 0.18, ease: "easeOut" }} className="gpu-animated bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 w-full sm:max-w-sm max-h-[90vh] rounded-t-[2.5rem] sm:rounded-[2.5rem] overflow-y-auto no-scrollbar relative shadow-2xl flex flex-col">
                            <AnimatePresence mode="wait" initial={false}>
                                {settingsView === "main" && (
                                    <motion.div key="main" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.14 }} className="w-full p-5 flex flex-col gap-1">
                                        <div className="flex justify-between items-center mb-4">
                                            <h3 className="text-lg font-black tracking-tight flex items-center gap-2 text-slate-950 dark:text-white"><Settings size={20} className="text-slate-600 dark:text-zinc-300" /> Settings</h3>
                                            <button onClick={() => setShowSettingsModal(false)} className="touch-target bg-slate-50 border border-slate-200 dark:bg-white/5 dark:border-white/10 rounded-xl text-slate-600 dark:text-zinc-300 flex items-center justify-center"><X size={18} /></button>
                                        </div>

                                        <div className="flex flex-col items-center justify-center bg-slate-50 dark:bg-[#06080f] border border-slate-100 dark:border-white/5 rounded-2xl p-4 mb-4">
                                            <div className="w-14 h-14 rounded-full bg-slate-200 dark:bg-zinc-800 text-slate-900 dark:text-white flex items-center justify-center text-xl font-black shadow-inner mb-2 border-2 border-white dark:border-white/20">
                                                {currentStudent?.name?.charAt(0)}
                                            </div>
                                            <h2 className="text-base font-black text-slate-950 dark:text-white">{currentStudent?.name}</h2>
                                            <p className="text-xs font-bold text-slate-500 dark:text-zinc-400 mt-0.5">{currentStudent?.batchName || "Student"}</p>
                                        </div>

                                        <div className="space-y-2.5">
                                            
                                            {/* THEME TOGGLE ADDED TO SETTINGS */}
                                            <div className="w-full flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 dark:bg-white/5 dark:border-white/10 rounded-xl transition-colors">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 rounded-lg bg-slate-200 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300 flex items-center justify-center"><Palette size={18} /></div>
                                                    <span className="font-bold text-slate-900 dark:text-white text-sm">App Theme</span>
                                                </div>
                                                <ThemeToggle compact />
                                            </div>

                                            {/* SWITCH CHILD BUTTON */}
                                            <motion.button whileTap={{ scale: 0.98 }} onClick={() => { setShowSettingsModal(false); setShowProfileModal(true); }} className="w-full flex items-center justify-between p-3.5 bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 rounded-xl transition-colors group">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 rounded-lg bg-blue-200 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 flex items-center justify-center group-hover:scale-105 transition-transform"><Users size={18} /></div>
                                                    <div className="text-left"><p className="font-bold text-slate-900 dark:text-white text-sm">Switch Child</p><p className="text-[10px] text-slate-500 dark:text-zinc-400 font-medium">Manage student profiles</p></div>
                                                </div>
                                                <ChevronRight size={16} className="text-slate-400 dark:text-zinc-500" />
                                            </motion.button>

                                            {adminUser && (
                                                <motion.button whileTap={{ scale: 0.98 }} onClick={() => router.push('/dashboard/admin')} className="w-full flex items-center justify-between p-3.5 bg-purple-50 dark:bg-purple-500/10 hover:bg-purple-100 dark:hover:bg-purple-500/20 rounded-xl border border-purple-200 dark:border-purple-800/30 transition-colors group">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-9 h-9 rounded-lg bg-purple-200 text-purple-600 dark:bg-purple-500/20 dark:text-purple-400 flex items-center justify-center group-hover:scale-105 transition-transform"><Shield size={18} /></div>
                                                        <div className="text-left"><p className="font-bold text-slate-900 dark:text-white text-sm">Switch to Admin</p><p className="text-[10px] text-slate-500 dark:text-zinc-400 font-medium">Return to dashboard</p></div>
                                                    </div>
                                                    <ChevronRight size={16} className="text-slate-400 dark:text-zinc-500" />
                                                </motion.button>
                                            )}

                                            <motion.button whileTap={{ scale: 0.98 }} onClick={() => navigateSettings("password")} className="w-full flex items-center justify-between p-3.5 bg-white border border-slate-200 hover:bg-slate-50 dark:bg-[#06080f] dark:border-white/5 dark:hover:bg-white/5 rounded-xl transition-colors group">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-zinc-300 flex items-center justify-center group-hover:scale-105 transition-transform"><Shield size={18} /></div>
                                                    <div className="text-left"><p className="font-bold text-slate-900 dark:text-white text-sm">Change Password</p><p className="text-[10px] text-slate-500 dark:text-zinc-400 font-medium">Update your credentials</p></div>
                                                </div>
                                                <ChevronRight size={16} className="text-slate-400 dark:text-zinc-500" />
                                            </motion.button>

                                            <motion.button whileTap={{ scale: 0.98 }} onClick={handleLogout} className="w-full flex items-center justify-between p-3.5 bg-red-50 hover:bg-red-100 border border-red-100 dark:bg-red-500/10 dark:hover:bg-red-500/20 dark:border-red-500/20 rounded-xl transition-all mt-2">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 rounded-lg bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-400 flex items-center justify-center"><LogOut size={18} /></div>
                                                    <div className="text-left"><p className="font-bold text-red-600 dark:text-red-400 text-sm">Logout</p></div>
                                                </div>
                                            </motion.button>
                                        </div>
                                    </motion.div>
                                )}
                                {settingsView === "password" && (
                                    <motion.div key="password" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} transition={{ duration: 0.14 }} className="w-full p-5 flex flex-col gap-1">
                                        <div className="flex justify-between items-center mb-4">
                                            <button onClick={() => { navigateSettings("main"); setPassMsg({ text: "", type: "" }); }} className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-950 dark:text-zinc-300 dark:hover:text-white transition-colors"><ChevronLeft size={16} /> Back</button>
                                            <button onClick={() => setShowSettingsModal(false)} className="touch-target bg-slate-50 border border-slate-200 dark:bg-white/5 dark:border-white/10 rounded-xl text-slate-600 dark:text-zinc-300 flex items-center justify-center"><X size={18} /></button>
                                        </div>
                                        <h3 className="text-lg font-black mb-4 text-slate-950 dark:text-white">Change Password</h3>
                                        <div className="space-y-3">
                                            <input type="password" placeholder="Current Password" value={passForm.current} onChange={e => setPassForm({ ...passForm, current: e.target.value })} className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-3 text-sm outline-none focus:border-blue-500 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 transition-colors" />
                                            <input type="password" placeholder="New Password" value={passForm.new} onChange={e => setPassForm({ ...passForm, new: e.target.value })} className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-3 text-sm outline-none focus:border-blue-500 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 transition-colors" />
                                            <input type="password" placeholder="Confirm New Password" value={passForm.confirm} onChange={e => setPassForm({ ...passForm, confirm: e.target.value })} className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-3 text-sm outline-none focus:border-blue-500 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 transition-colors" />
                                            {passMsg.text && <p className={`text-xs font-bold p-3 rounded-xl border ${passMsg.type === 'error' ? 'bg-red-50 border-red-200 text-red-600 dark:bg-red-500/10 dark:border-red-500/20 dark:text-red-400' : 'bg-emerald-50 border-emerald-200 text-emerald-600 dark:bg-emerald-500/10 dark:border-emerald-500/20 dark:text-emerald-400'}`}>{passMsg.text}</p>}
                                            <motion.button whileTap={{ scale: 0.98 }} onClick={handlePasswordChange} className="w-full bg-slate-900 text-white dark:bg-white dark:text-slate-950 py-3 rounded-xl text-sm font-bold hover:bg-black dark:hover:bg-slate-200 transition mt-2">Save Password</motion.button>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
            <AnimatePresence>
                {showAddModal && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.15 } }} exit={{ opacity: 0, transition: { duration: 0.12 } }} className="fixed inset-0 z-[110] bg-slate-950/60 dark:bg-black/75 backdrop-blur-[2px] sm:backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
                        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }} transition={{ duration: 0.18, ease: "easeOut" }} className="gpu-animated bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 w-full sm:max-w-sm rounded-t-[2.5rem] sm:rounded-[2.5rem] p-6 md:p-8 shadow-2xl">
                            <h3 className="text-xl md:text-2xl font-black mb-5 md:mb-6 text-slate-950 dark:text-white">Add Child</h3>
                            <form onSubmit={addNewChild} className="space-y-3 md:space-y-4">
                                <input required placeholder="Student Name" className="w-full p-3.5 md:p-4 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-sm md:text-base text-slate-900 dark:text-white outline-none focus:border-blue-500 placeholder:text-slate-400 dark:placeholder:text-zinc-500 transition-colors" onChange={e => setAddForm({ ...addForm, name: e.target.value })} />
                                <input required placeholder="Contact / Phone Info" className="w-full p-3.5 md:p-4 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-sm md:text-base text-slate-900 dark:text-white outline-none focus:border-blue-500 placeholder:text-slate-400 dark:placeholder:text-zinc-500 transition-colors" onChange={e => setAddForm({ ...addForm, phone: e.target.value })} />
                                {addError && <p className="text-red-600 text-xs md:text-sm font-bold bg-red-50 border border-red-200 dark:bg-red-500/10 dark:border-red-500/20 dark:text-red-400 p-3 rounded-xl">{addError}</p>}
                                <div className="flex gap-3 pt-3 md:pt-4">
                                    <motion.button whileTap={{ scale: 0.98 }} type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-3.5 md:py-4 font-bold text-sm md:text-base text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-white/10 rounded-2xl border border-transparent transition-all">Cancel</motion.button>
                                    <motion.button whileTap={{ scale: 0.98 }} className="flex-1 bg-slate-900 dark:bg-white text-white dark:text-slate-950 py-3.5 md:py-4 rounded-2xl font-bold text-sm md:text-base hover:bg-black dark:hover:bg-slate-200 transition-all shadow-lg">Add</motion.button>
                                </div>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

export default function StudentPortalPage() {
    return (
        <Suspense fallback={<div className="app-shell min-h-screen flex items-center justify-center text-slate-500 dark:text-zinc-500 font-bold">Loading...</div>}>
            <StudentContent />
        </Suspense>
    );
}