// src/app/login/page.js
"use client";
import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { getInstitution, getBranches } from "@/lib/supabaseDb";
import { Lock, User, School, Loader2, GraduationCap, ShieldCheck, Building2, ChevronRight, ArrowLeft, MapPin } from "lucide-react";

function LoginPortal() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loginAdmin } = useAuth();
  
  const [activeTab, setActiveTab] = useState("student"); 
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [step, setStep] = useState(1);
  const [schoolName, setSchoolName] = useState("");
  const [institutionCode, setInstitutionCode] = useState(() => searchParams.get("code")?.toUpperCase() || "");
  const [branches, setBranches] = useState<any[]>([]);
  const [selectedBranch, setSelectedBranch] = useState("");
  
  const [studentForm, setStudentForm] = useState({ name: "", passwordInput: "" });
  const [adminForm, setAdminForm] = useState({ username: "", password: "" });

  const verifyCode = useCallback(async (codeToVerify: string) => {
    setLoading(true);
    setError("");
    try {
      const code = codeToVerify.toUpperCase().trim();
      const inst = await getInstitution(code);
      
      if (inst) {
        setSchoolName(inst.name);
        setInstitutionCode(code);
        
        const branchList = await getBranches(code);
        setBranches(branchList);
        
        if (branchList.length > 1) {
            setStep(2); 
        } else {
            setSelectedBranch(branchList[0]?.id || "main-branch");
            setStep(3); 
        }
      } else {
        setError("Institution Code not found.");
        setStep(1);
      }
    } catch (err: any) {
      setError("Failed to verify: " + err.message);
      setStep(1);
    }
    setLoading(false);
  }, []);

  // --- AUTO-LOGIN & URL CODE LOGIC ---
  useEffect(() => {
    // 1. Check for existing session (Persistent Login)
    const adminSession = localStorage.getItem("eduSmartUser");
    const studentSession = localStorage.getItem("eduSmartStudent");

    if (adminSession) {
        router.replace("/dashboard/admin");
        return;
    }
    if (studentSession) {
        router.replace("/student");
        return;
    }

    // 2. If no session, check for Magic Link in URL
    const urlCode = searchParams.get("code");
    if (urlCode) {
        queueMicrotask(() => {
            void verifyCode(urlCode);
        });
    }
  }, [searchParams, router, verifyCode]);

  const handleCheckCode = (e: React.FormEvent) => {
    e.preventDefault();
    verifyCode(institutionCode);
  };

  const handleStudentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
        const code = institutionCode.toUpperCase().trim();
        const inputName = String(studentForm.name).trim();
        const inputPass = String(studentForm.passwordInput).trim();

        const res = await fetch("/api/auth/student-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            institutionCode: code,
            branchId: selectedBranch,
            name: inputName,
            password: inputPass,
          }),
        });

        const data = await res.json();

        if (res.ok && data.success && data.student) {
            localStorage.setItem("eduSmartStudent", JSON.stringify(data.student));
            localStorage.setItem("eduSmartStudentsList", JSON.stringify([data.student]));
            router.push("/student"); 
        } else {
            setError(data.message || "Invalid Credentials. Please check Name and Password/Phone.");
        }
    } catch (err: any) {
        console.error("Login Error:", err);
        setError("Login failed: " + err.message);
    }
    setLoading(false);
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await loginAdmin(adminForm.username, adminForm.password, institutionCode.toUpperCase());
    if (!res.success) {
      setError(res.message || "Failed to log in.");
    }
    setLoading(false);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 to-blue-50 font-sans p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-white/50">
        
        {/* Header */}
        <div className="bg-slate-900 p-8 text-center relative overflow-hidden transition-all duration-500">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500 rounded-full blur-3xl -mr-10 -mt-10 opacity-20"></div>
            <div className="relative z-10">
                <div className="mx-auto w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center backdrop-blur-md mb-4 border border-white/10">
                    <School className="text-blue-400" size={32} aria-hidden="true" />
                </div>
                <h1 className="text-2xl font-black text-white tracking-tight">
                    {schoolName || "EduSmart Portal"}
                </h1>
                {step > 1 && activeTab === "student" && (
                    <button type="button" className="text-blue-300 text-sm mt-2 font-medium inline-flex justify-center items-center gap-1 cursor-pointer hover:text-white transition" onClick={() => setStep(1)}>
                        <ArrowLeft size={14} aria-hidden="true"/> Change Institute
                    </button>
                )}
            </div>
        </div>

        {/* Tabs */}
        {step === 1 && (
            <div className="flex border-b border-slate-100 p-2 gap-2 bg-slate-50" role="tablist" aria-label="Portal role">
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "student"}
                    onClick={() => {setActiveTab("student"); setError("");}}
                    className={`flex-1 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                        activeTab === "student" ? "bg-white text-blue-600 shadow-sm border border-slate-200" : "text-slate-600 hover:text-slate-800 hover:bg-slate-100"
                    }`}
                >
                    <GraduationCap size={18} aria-hidden="true"/> Student
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "admin"}
                    onClick={() => {setActiveTab("admin"); setError("");}}
                    className={`flex-1 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                        activeTab === "admin" ? "bg-white text-blue-600 shadow-sm border border-slate-200" : "text-slate-600 hover:text-slate-800 hover:bg-slate-100"
                    }`}
                >
                    <ShieldCheck size={18} aria-hidden="true"/> Admin
                </button>
            </div>
        )}

        <div className="p-8">
            <AnimatePresence mode="wait" initial={false}>
            {/* STUDENT FLOW */}
            {activeTab === "student" && (
                <motion.div
                    key={`student-step-${step}`}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: "easeOut" }}
                    className="space-y-5"
                >
                    {/* Step 1: Institution Code */}
                    {step === 1 && (
                        <form onSubmit={handleCheckCode} className="space-y-4">
                            <div className="relative group">
                                <Building2 size={18} aria-hidden="true" className="absolute left-4 top-4 text-slate-400 group-focus-within:text-blue-500 transition"/>
                                <input required aria-label="Institution Code" placeholder="Enter Institution Code" 
                                    className="w-full pl-12 p-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition font-bold text-slate-700 uppercase"
                                    value={institutionCode}
                                    onChange={e => setInstitutionCode(e.target.value)}
                                />
                            </div>
                            {error && <p className="text-red-500 text-center text-xs font-bold bg-red-50 p-3 rounded-xl border border-red-100">{error}</p>}
                            <button disabled={loading} className="w-full bg-slate-900 text-white py-4 rounded-xl font-bold hover:bg-black transition shadow-lg shadow-slate-200 flex justify-center items-center gap-2">
                                {loading ? <Loader2 className="animate-spin" size={20} /> : <>Verify Code <ChevronRight size={18}/></>}
                            </button>
                        </form>
                    )}

                    {/* Step 2: Branch Selection */}
                    {step === 2 && (
                        <div className="space-y-4">
                            <p className="text-sm font-bold text-slate-500 text-center mb-4">Select your campus</p>
                            <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                                {branches.map((branch) => (
                                    <button 
                                        key={branch.id}
                                        onClick={() => { setSelectedBranch(branch.id); setStep(3); }}
                                        className="w-full flex items-center gap-3 p-4 bg-slate-50 border border-slate-200 hover:border-blue-500 hover:bg-blue-50 rounded-xl transition text-left group"
                                    >
                                        <div className="bg-white p-2 rounded-lg border border-slate-200 group-hover:border-blue-200 group-hover:text-blue-600 transition">
                                            <MapPin size={18} />
                                        </div>
                                        <span className="font-bold text-slate-700 group-hover:text-blue-700">{branch.name}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Step 3: Login Credentials */}
                    {step === 3 && (
                        <form onSubmit={handleStudentLogin} className="space-y-4">
                            <div className="relative group">
                                <User size={18} aria-hidden="true" className="absolute left-4 top-4 text-slate-400 group-focus-within:text-blue-500 transition"/>
                                <input required aria-label="Student Name" placeholder="Student Name" 
                                    className="w-full pl-12 p-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition font-medium text-slate-700"
                                    onChange={e => setStudentForm({...studentForm, name: e.target.value})}
                                />
                            </div>
                            <div className="relative group">
                                <Lock size={18} aria-hidden="true" className="absolute left-4 top-4 text-slate-400 group-focus-within:text-blue-500 transition"/>
                                <input required aria-label="Password or Phone Number" type="password" placeholder="Password or Phone Number" 
                                    className="w-full pl-12 p-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition font-medium text-slate-700"
                                    onChange={e => setStudentForm({...studentForm, passwordInput: e.target.value})}
                                />
                            </div>
                            {error && <p className="text-red-500 text-center text-xs font-bold bg-red-50 p-3 rounded-xl border border-red-100">{error}</p>}
                            <button disabled={loading} className="w-full bg-slate-900 text-white py-4 rounded-xl font-bold hover:bg-black transition shadow-lg shadow-slate-200 flex justify-center items-center gap-2">
                                {loading ? <Loader2 className="animate-spin" size={20} /> : "Enter Classroom"}
                            </button>
                        </form>
                    )}
                </motion.div>
            )}

            {/* ADMIN FLOW */}
            {activeTab === "admin" && (
                <motion.form
                    key="admin-flow"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: "easeOut" }}
                    onSubmit={handleAdminLogin}
                    className="space-y-5"
                >
                    <div className="space-y-4">
                        <div className="relative group">
                            <Building2 size={18} aria-hidden="true" className="absolute left-4 top-4 text-slate-400 group-focus-within:text-blue-500 transition"/>
                            <input required aria-label="Institution Code" placeholder="Institution Code" 
                                value={institutionCode}
                                className="w-full pl-12 p-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition font-bold text-slate-700 uppercase"
                                onChange={e => setInstitutionCode(e.target.value)}
                            />
                        </div>
                        <div className="relative group">
                            <User size={18} aria-hidden="true" className="absolute left-4 top-4 text-slate-400 group-focus-within:text-blue-500 transition"/>
                            <input required aria-label="Admin Username" placeholder="Admin Username" 
                                className="w-full pl-12 p-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition font-medium text-slate-700"
                                onChange={e => setAdminForm({...adminForm, username: e.target.value})}
                            />
                        </div>
                        <div className="relative group">
                            <Lock size={18} aria-hidden="true" className="absolute left-4 top-4 text-slate-400 group-focus-within:text-blue-500 transition"/>
                            <input type="password" required aria-label="Admin Password" placeholder="Password" 
                                className="w-full pl-12 p-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition font-medium text-slate-700"
                                onChange={e => setAdminForm({...adminForm, password: e.target.value})}
                            />
                        </div>
                    </div>
                    {error && <p className="text-red-500 text-center text-xs font-bold bg-red-50 p-3 rounded-xl border border-red-100">{error}</p>}
                    <button disabled={loading} className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold hover:bg-blue-700 transition shadow-lg shadow-blue-200 flex justify-center items-center gap-2">
                        {loading ? <Loader2 className="animate-spin" size={20} /> : "Admin Login"}
                    </button>
                </motion.form>
            )}
            </AnimatePresence>

            {!institutionCode && (
                <div className="mt-8 pt-6 border-t border-slate-100 text-center">
                    <p className="text-xs text-slate-600 mb-2">Tutor or Coaching Owner?</p>
                    <a href="/register" className="inline-block text-sm font-bold text-blue-600 hover:text-blue-700 hover:underline transition">
                        Register Your Coaching Free →
                    </a>
                </div>
            )}
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-slate-50"><Loader2 className="animate-spin text-blue-500" size={32}/></div>}>
      <LoginPortal />
    </Suspense>
  );
}