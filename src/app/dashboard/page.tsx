"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { GraduationCap, BookOpenCheck, Plus, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  StudentDashboardView,
  StudentDashboardPayload,
} from "@/components/dashboard/student-dashboard";
import {
  TeacherDashboardView,
  TeacherDashboardPayload,
} from "@/components/dashboard/teacher-dashboard";
import { useLanguage } from "@/context/language-context";
import { logger } from "@/lib/logger";

interface DashboardResponse {
  role: string;
  user: { id: string; name: string; email: string; role: string } | null;
  studentData: StudentDashboardPayload;
  teacherData: TeacherDashboardPayload | null;
}

function DashboardContent() {
  const { t } = useLanguage();
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [adminViewMode, setAdminViewMode] = useState<"teacher" | "student">("teacher");

  const loadDashboard = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    fetch("/api/dashboard/stats", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => setData(json))
      .catch((err) => logger.traceError("DashboardPage:Stats", "Failed to load dashboard", err))
      .finally(() => {
        if (!silent) setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadDashboard();
    const onRefresh = () => loadDashboard(true);
    window.addEventListener("qm-quizzes-changed", onRefresh);
    window.addEventListener("focus", onRefresh);
    let ch: BroadcastChannel | null = null;
    try {
      ch = new BroadcastChannel("qm-sync");
      ch.onmessage = () => loadDashboard(true);
    } catch {}
    return () => {
      window.removeEventListener("qm-quizzes-changed", onRefresh);
      window.removeEventListener("focus", onRefresh);
      ch?.close();
    };
  }, [loadDashboard]);

  if (loading || !data) {
    return (
      <div className="mx-auto max-w-[1120px] px-4 sm:px-6 py-12 space-y-6">
        <div className="h-10 w-64 rounded-xl bg-slate-200 dark:bg-zinc-800 animate-pulse" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200 dark:bg-zinc-800 animate-pulse" />
          ))}
        </div>
        <div className="h-64 rounded-2xl bg-slate-200 dark:bg-zinc-800 animate-pulse" />
      </div>
    );
  }

  const isTeacher = data.role === "CREATOR";
  const isAdmin = data.role === "SUPER_ADMIN";

  return (
    <div className="mx-auto max-w-[1120px] px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950/40 px-3 py-1 text-xs font-semibold text-[#2563EB] dark:text-blue-300 mb-2">
            {isAdmin ? (
              <>
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span>Admin Workspace</span>
              </>
            ) : isTeacher ? (
              <>
                <BookOpenCheck className="h-3.5 w-3.5 text-[#F97316]" />
                <span>Teacher / Institute Dashboard</span>
              </>
            ) : (
              <>
                <GraduationCap className="h-3.5 w-3.5" />
                <span>Student Learning Dashboard</span>
              </>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F2A5C] dark:text-[#FAFAFA]">
            {data.user ? `Welcome back, ${data.user.name}` : t("Dashboard", "डैशबोर्ड")}
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#A1A1AA] mt-1">
            {isTeacher
              ? "Manage quizzes, monitor student participation, and track cohort analytics."
              : "Minimal overview of your performance analytics, attempt history, and earned certificates."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <>
              <div className="inline-flex rounded-xl border border-[#E2E8F0] dark:border-[#27272A] p-1 bg-white dark:bg-[#18181B]">
                <button
                  id="admin-view-teacher-btn"
                  name="adminViewTeacher"
                  type="button"
                  onClick={() => setAdminViewMode("teacher")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    adminViewMode === "teacher" ? "bg-[#2563EB] text-white" : "text-[#64748B]"
                  }`}
                >
                  Teacher View
                </button>
                <button
                  id="admin-view-student-btn"
                  name="adminViewStudent"
                  type="button"
                  onClick={() => setAdminViewMode("student")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    adminViewMode === "student" ? "bg-[#2563EB] text-white" : "text-[#64748B]"
                  }`}
                >
                  Student View
                </button>
              </div>
              <Link href="/admin">
                <Button size="sm" variant="outline" className="text-xs">
                  Admin Console
                </Button>
              </Link>
            </>
          )}

          {(isTeacher || isAdmin) && (
            <Link href="/create-quiz">
              <Button size="sm" className="text-xs">
                <Plus className="h-3.5 w-3.5 mr-1" />
                {t("Create Quiz", "क्विज़ बनाएं")}
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Role-Specific Dashboard Body */}
      {isTeacher && data.teacherData ? (
        <TeacherDashboardView data={data.teacherData} onRefresh={loadDashboard} />
      ) : isAdmin && adminViewMode === "teacher" && data.teacherData ? (
        <TeacherDashboardView data={data.teacherData} onRefresh={loadDashboard} />
      ) : data.studentData ? (
        <StudentDashboardView data={data.studentData} />
      ) : (
        <Card className="p-10 text-center text-sm text-[#64748B]">
          Unable to load dashboard data.
        </Card>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1120px] px-4 py-20 text-center text-[#475569]">
          Loading dashboard...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
