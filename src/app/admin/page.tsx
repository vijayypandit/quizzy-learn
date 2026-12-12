"use client";

import { useState, useEffect, Suspense, useCallback } from "react";
import Link from "next/link";
import {
  ShieldAlert,
  Check,
  X,
  ShieldCheck,
  Users,
  BookOpenCheck,
  Building2,
  FileText,
  PlayCircle,
  Clock,
  Activity,
  Award,
  Search,
  BarChart3,
  Trash2,
  Download,
  FileJson,
  Printer,
  MessageSquare,
  FileSpreadsheet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  AnalyticsBarChart,
  AnalyticsDoughnutChart,
  AnalyticsLineChart,
  AnalyticsPieChart,
} from "@/components/analytics/charts";
import { ApprovalBadge, LiveCountdown } from "@/components/quiz/live-countdown";
import { useLanguage } from "@/context/language-context";
import { useToast } from "@/context/toast-context";

interface AdminOverviewData {
  stats: {
    totalStudents: number;
    totalTeachers: number;
    totalInstitutes: number;
    totalQuizzes: number;
    liveQuizzes: number;
    pendingApprovals: number;
    totalAttempts: number;
    passedAttempts: number;
    failedAttempts: number;
  };
  students: Array<{
    id: string;
    name: string;
    email: string;
    status: string;
    attemptsCount: number;
    avgPercentage: number;
    createdAt: string;
  }>;
  teachers: Array<{
    id: string;
    name: string;
    email: string;
    status: string;
    quizzesCount: number;
    organizationName: string;
    createdAt: string;
  }>;
  organizations: Array<{
    id: string;
    name: string;
    email?: string;
    purpose?: string;
    status: string;
    quizzesCount?: number;
    teachersCount?: number;
    createdAt: string;
  }>;
  quizzes: Array<{
    id: string;
    titleEn: string;
    subject: string;
    status: string;
    approvalStatus: "PENDING_APPROVAL" | "APPROVED" | "REJECTED";
    rejectionReason?: string | null;
    scheduleStatus: "LIVE" | "UPCOMING" | "EXPIRED";
    startAt?: string | null;
    endAt?: string | null;
    createdAt: string;
  }>;
  feedbacks?: Array<{
    id: string;
    name: string;
    role: string;
    rating: number;
    message: string;
    createdAt: string;
  }>;
  charts: {
    studentRegistrationTrends: Array<{ date: string; count: number }>;
    teacherRegistrationTrends: Array<{ date: string; count: number }>;
    instituteStats: Array<{ name: string; value: number }>;
    quizCreationTrends: Array<{ date: string; count: number }>;
    approvalDistribution: Array<{ name: string; value: number }>;
    scheduleDistribution: Array<{ name: string; value: number }>;
    attemptsTrends: Array<{ date: string; count: number }>;
    passFailDistribution: Array<{ name: string; value: number }>;
  };
}

function AdminContent() {
  const { t } = useLanguage();
  const { toast } = useToast();

  const [sessionRole, setSessionRole] = useState<string | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((d) => setSessionRole(d.user?.role || "LEARNER"))
      .catch(() => setSessionRole("LEARNER"))
      .finally(() => setAuthLoaded(true));
  }, []);

  const isAuthorized = sessionRole === "SUPER_ADMIN";

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [activeTab, setActiveTab] = useState<
    "quizzes" | "students" | "teachers" | "orgs" | "analytics" | "feedbacks"
  >("quizzes");
  const [quizFilter, setQuizFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [rejectingQuizId, setRejectingQuizId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [submittingApprovalId, setSubmittingApprovalId] = useState<string | null>(null);

  const fetchOverview = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setOverview(data);
      }
    } catch {
      toast(t("Failed to load admin overview", "एडमिन डेटा लोड करने में विफल"), "error");
    }
  }, [t, toast]);

  useEffect(() => {
    if (authLoaded && isAuthorized) {
      fetchOverview();
    }
  }, [authLoaded, isAuthorized, fetchOverview]);

  if (!authLoaded) {
    return (
      <div className="mx-auto max-w-[500px] px-4 py-24 text-center text-sm text-[#475569]">
        Checking admin permissions...
      </div>
    );
  }

  // Non-admin 403 Forbidden check (TC5.5)
  if (!isAuthorized) {
    return (
      <div className="mx-auto max-w-[500px] px-4 py-24 text-center">
        <Card className="p-8 space-y-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100 text-red-600 mx-auto">
            <ShieldAlert className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
            403 - Forbidden Access
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#A1A1AA]">
            You do not have SUPER_ADMIN permissions to view the platform administration console.
          </p>
          <Link href="/">
            <Button variant="primary">Return Home</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const handleOrgStatus = async (orgId: string, status: "APPROVED" | "REJECTED") => {
    const res = await fetch(`/api/organizations/${orgId}/status`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      toast(`Organization ${status.toLowerCase()}!`);
      fetchOverview();
    }
  };

  const handleQuizApproval = async (
    quizId: string,
    approvalStatus: "APPROVED" | "REJECTED",
    reason?: string
  ) => {
    const trimmedReason = String(reason || "").trim();
    if (approvalStatus === "REJECTED" && !trimmedReason) {
      toast("Please enter a rejection reason before confirming.", "error");
      return;
    }
    setSubmittingApprovalId(quizId);
    try {
      const res = await fetch(`/api/admin/quizzes/${quizId}/approval`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approvalStatus, rejectionReason: trimmedReason || undefined }),
      });
      if (res.ok) {
        toast(`Quiz ${approvalStatus === "APPROVED" ? "approved" : "rejected"}!`);
        setRejectingQuizId(null);
        setRejectionReason("");
        await fetchOverview();
        try {
          window.dispatchEvent(new Event("qm-quizzes-changed"));
          const ch = new BroadcastChannel("qm-sync");
          ch.postMessage({ type: "quiz-approval-updated", quizId, approvalStatus });
          ch.close();
        } catch {}
      } else {
        const err = await res.json().catch(() => ({}));
        toast(err.error || "Failed to update approval", "error");
      }
    } catch {
      toast("Network error while updating approval", "error");
    } finally {
      setSubmittingApprovalId(null);
    }
  };

  const handleDeleteQuiz = async (quizId: string, title: string) => {
    setSubmittingApprovalId(quizId);
    try {
      const res = await fetch(`/api/quizzes/${quizId}`, { method: "DELETE" });
      if (res.ok) {
        toast(`Deleted quiz "${title}"`);
        await fetchOverview();
      } else {
        const err = await res.json().catch(() => ({}));
        toast(err.error || "Failed to delete quiz", "error");
      }
    } catch {
      toast("Network error while deleting quiz", "error");
    } finally {
      setSubmittingApprovalId(null);
    }
  };

  const handleToggleQuizPublish = async (quizId: string, nextStatus: "PUBLISHED" | "DRAFT") => {
    setSubmittingApprovalId(quizId);
    try {
      const res = await fetch(`/api/quizzes/${quizId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        toast(nextStatus === "PUBLISHED" ? "Quiz published!" : "Quiz moved to Unlisted / Draft.");
        await fetchOverview();
      } else {
        toast("Failed to update quiz publish status", "error");
      }
    } catch {
      toast("Network error while updating quiz", "error");
    } finally {
      setSubmittingApprovalId(null);
    }
  };

  const handleExportAdminCsv = () => {
    if (!overview) return;
    const headers = ["Type", "Name/Title", "Email/Subject", "Status", "Metric"];
    const rows = [
      ...overview.students.map((s) => ["Student", `"${s.name}"`, s.email, s.status, `${s.avgPercentage}% (${s.attemptsCount} attempts)`]),
      ...overview.teachers.map((tc) => ["Teacher", `"${tc.name}"`, tc.email, tc.status, `${tc.quizzesCount} quizzes`]),
      ...overview.quizzes.map((q) => ["Quiz", `"${q.titleEn}"`, q.subject, `${q.status}/${q.approvalStatus}`, q.scheduleStatus]),
    ];
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "platform-admin-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportAdminJson = () => {
    if (!overview) return;
    const blob = new Blob([JSON.stringify(overview, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "platform-admin-report.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUserStatus = async (userId: string, status: "ACTIVE" | "SUSPENDED") => {
    const res = await fetch(`/api/admin/users/${userId}/status`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      toast(`User account ${status.toLowerCase()}`);
      fetchOverview();
    }
  };

  const stats = overview?.stats;
  const statCards = stats
    ? [
        { label: "Total Students", value: stats.totalStudents, icon: Users, color: "text-[#2563EB] bg-blue-50 dark:bg-blue-950/40" },
        { label: "Total Teachers", value: stats.totalTeachers, icon: BookOpenCheck, color: "text-[#F97316] bg-orange-50 dark:bg-orange-950/40" },
        { label: "Total Institutes", value: stats.totalInstitutes, icon: Building2, color: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40" },
        { label: "Total Quizzes", value: stats.totalQuizzes, icon: FileText, color: "text-purple-600 bg-purple-50 dark:bg-purple-950/40" },
        { label: "Live Quizzes", value: stats.liveQuizzes, icon: PlayCircle, color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40" },
        { label: "Pending Approvals", value: stats.pendingApprovals, icon: Clock, color: "text-amber-600 bg-amber-50 dark:bg-amber-950/40" },
        { label: "Total Attempts", value: stats.totalAttempts, icon: Activity, color: "text-cyan-600 bg-cyan-50 dark:bg-cyan-950/40" },
        {
          label: "Pass / Fail",
          value: `${stats.passedAttempts} / ${stats.failedAttempts}`,
          icon: Award,
          color: "text-green-600 bg-green-50 dark:bg-green-950/40",
        },
      ]
    : [];

  const filteredQuizzes = (overview?.quizzes || []).filter((q) => {
    const matchesSearch =
      !searchQuery.trim() ||
      q.titleEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.subject.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;
    if (quizFilter === "ALL") return true;
    if (quizFilter === "DRAFT") return q.status === "DRAFT";
    if (["PENDING_APPROVAL", "APPROVED", "REJECTED"].includes(quizFilter)) {
      return q.approvalStatus === quizFilter;
    }
    return q.scheduleStatus === quizFilter;
  });

  const filteredStudents = (overview?.students || []).filter(
    (s) =>
      !searchQuery.trim() ||
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredTeachers = (overview?.teachers || []).filter(
    (tc) =>
      !searchQuery.trim() ||
      tc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tc.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredOrgs = (overview?.organizations || []).filter(
    (o) =>
      !searchQuery.trim() ||
      o.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-[1120px] px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40 text-[#2563EB]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F2A5C] dark:text-[#FAFAFA]">
              Platform Admin Console
            </h1>
            <p className="text-sm text-[#475569] dark:text-[#A1A1AA]">
              Manage students, teachers, institutes, quiz approvals, and platform-wide analytics.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/create-quiz">
            <Button size="sm" variant="primary" className="h-8 text-xs">
              <FileSpreadsheet className="h-3.5 w-3.5 mr-1.5" />
              Create / Upload Quiz
            </Button>
          </Link>
          <Button size="sm" variant="outline" className="h-8 text-xs" onClick={handleExportAdminCsv}>
            <Download className="h-3.5 w-3.5 mr-1" />
            Export CSV
          </Button>
          <Button size="sm" variant="outline" className="h-8 text-xs" onClick={handleExportAdminJson}>
            <FileJson className="h-3.5 w-3.5 mr-1" />
            Export JSON
          </Button>
          <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5 mr-1" />
            Print / PDF
          </Button>
        </div>
      </div>

      {/* 8 Statistical Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {statCards.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="p-4 flex items-center gap-3.5">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${s.color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-[#64748B] dark:text-[#A1A1AA]">{s.label}</p>
                <p className="text-xl font-extrabold text-[#0F2A5C] dark:text-[#FAFAFA]">{s.value}</p>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#27272A] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "quizzes" as const, label: `Quizzes & Approvals (${overview?.quizzes.length || 0})` },
            { id: "students" as const, label: `Students (${overview?.students.length || 0})` },
            { id: "teachers" as const, label: `Teachers (${overview?.teachers.length || 0})` },
            { id: "orgs" as const, label: `Institutes (${overview?.organizations.length || 0})` },
            { id: "feedbacks" as const, label: `Feedbacks (${overview?.feedbacks?.length || 0})` },
            { id: "analytics" as const, label: "Platform Analytics (10 Charts)" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                activeTab === tab.id
                  ? "bg-[#2563EB] text-white shadow-sm"
                  : "bg-white dark:bg-[#18181B] text-[#475569] dark:text-[#A1A1AA] border border-[#E2E8F0] dark:border-[#27272A]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#94A3B8]" />
          <Input
            placeholder="Search name, email, or quiz..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 h-9 text-xs"
          />
        </div>
      </div>

      {/* Tab 1: Quiz Approval & Global Management */}
      {activeTab === "quizzes" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "ALL", label: "All" },
              { id: "DRAFT", label: "Unlisted / Drafts" },
              { id: "PENDING_APPROVAL", label: "Pending Approval" },
              { id: "APPROVED", label: "Approved" },
              { id: "REJECTED", label: "Rejected" },
              { id: "LIVE", label: "Live" },
              { id: "UPCOMING", label: "Upcoming" },
              { id: "EXPIRED", label: "Expired" },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setQuizFilter(f.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  quizFilter === f.id
                    ? "bg-[#F97316] text-white"
                    : "bg-[#F1F5F9] dark:bg-[#18181B] text-[#475569] dark:text-[#A1A1AA]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredQuizzes.map((quiz) => (
              <Card key={quiz.id} className="p-4 flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
                        {quiz.titleEn}
                      </span>
                      <span className="rounded-full bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 text-[11px] font-semibold text-[#2563EB]">
                        {quiz.subject}
                      </span>
                      <ApprovalBadge status={quiz.approvalStatus} />
                      {quiz.status === "DRAFT" && (
                        <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          Unlisted / Draft
                        </span>
                      )}
                      <LiveCountdown startAt={quiz.startAt} endAt={quiz.endAt} />
                    </div>
                    {quiz.rejectionReason && (
                      <p className="text-xs text-red-600">
                        Rejection reason: {quiz.rejectionReason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {quiz.status === "DRAFT" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs"
                        disabled={submittingApprovalId === quiz.id}
                        onClick={() => handleToggleQuizPublish(quiz.id, "PUBLISHED")}
                      >
                        Publish
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs"
                        disabled={submittingApprovalId === quiz.id}
                        onClick={() => handleToggleQuizPublish(quiz.id, "DRAFT")}
                      >
                        Unlist
                      </Button>
                    )}
                    {quiz.approvalStatus !== "APPROVED" && (
                      <Button
                        size="sm"
                        className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700"
                        disabled={submittingApprovalId === quiz.id}
                        onClick={() => handleQuizApproval(quiz.id, "APPROVED")}
                      >
                        <Check className="h-3.5 w-3.5 mr-1" />
                        {submittingApprovalId === quiz.id ? "Saving..." : "Approve"}
                      </Button>
                    )}
                    {quiz.approvalStatus !== "REJECTED" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs text-red-600 border-red-200 hover:bg-red-50"
                        disabled={submittingApprovalId === quiz.id}
                        onClick={() => {
                          setRejectingQuizId(quiz.id);
                          setRejectionReason("");
                        }}
                      >
                        <X className="h-3.5 w-3.5 mr-1" />
                        Reject
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs text-red-600 border-red-200 hover:bg-red-50"
                      disabled={submittingApprovalId === quiz.id}
                      onClick={() => handleDeleteQuiz(quiz.id, quiz.titleEn)}
                      title="Delete Quiz"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {rejectingQuizId === quiz.id && (
                  <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#27272A]">
                    <Input
                      placeholder="Enter rejection reason (visible to teacher)..."
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      className="h-9 text-xs flex-1"
                    />
                    <Button
                      size="sm"
                      className="h-9 text-xs bg-red-600 hover:bg-red-700"
                      disabled={submittingApprovalId === quiz.id}
                      onClick={() => handleQuizApproval(quiz.id, "REJECTED", rejectionReason)}
                    >
                      {submittingApprovalId === quiz.id ? "Rejecting..." : "Confirm Reject"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-9 text-xs"
                      onClick={() => setRejectingQuizId(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Students Management + Student Visual Analytics */}
      {activeTab === "students" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <AnalyticsBarChart
              title="Student Average Score (%)"
              subtitle="Performance across registered students"
              data={filteredStudents.slice(0, 10).map((s) => ({
                student: s.name.split(" ")[0] || s.name,
                avgPercentage: s.avgPercentage,
              }))}
              xKey="student"
              yKey="avgPercentage"
              yLabel="Avg %"
              color="#2563EB"
            />
            <AnalyticsPieChart
              title="Student Account Status (Pie Chart)"
              subtitle="Active vs Suspended students"
              data={[
                { name: "Active", value: filteredStudents.filter((s) => s.status !== "SUSPENDED").length },
                { name: "Suspended", value: filteredStudents.filter((s) => s.status === "SUSPENDED").length },
              ]}
              colors={["#10B981", "#EF4444"]}
            />
          </div>

          <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] dark:bg-[#18181C] border-b border-[#E2E8F0] dark:border-[#27272A] text-[#64748B]">
                <tr>
                  <th className="p-3.5 font-semibold">Student</th>
                  <th className="p-3.5 font-semibold">Email</th>
                  <th className="p-3.5 font-semibold">Attempts</th>
                  <th className="p-3.5 font-semibold">Avg Score</th>
                  <th className="p-3.5 font-semibold">Status</th>
                  <th className="p-3.5 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#27272A]">
                {filteredStudents.map((s) => (
                  <tr key={s.id}>
                    <td className="p-3.5 font-semibold">{s.name}</td>
                    <td className="p-3.5 text-[#64748B]">{s.email}</td>
                    <td className="p-3.5">{s.attemptsCount}</td>
                    <td className="p-3.5 font-bold text-[#2563EB]">{s.avgPercentage}%</td>
                    <td className="p-3.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          s.status === "SUSPENDED"
                            ? "bg-red-50 text-red-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() =>
                          handleUserStatus(s.id, s.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED")
                        }
                      >
                        {s.status === "SUSPENDED" ? "Activate" : "Suspend"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        </div>
      )}

      {/* Tab 3: Teachers Management + Teacher Visual Analytics */}
      {activeTab === "teachers" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <AnalyticsBarChart
              title="Quizzes Created per Teacher"
              subtitle="Assessment output across faculty & institutes"
              data={filteredTeachers.slice(0, 10).map((tc) => ({
                teacher: tc.name.split(" ")[0] || tc.name,
                quizzesCount: tc.quizzesCount,
              }))}
              xKey="teacher"
              yKey="quizzesCount"
              yLabel="Quizzes"
              color="#F97316"
            />
            <AnalyticsPieChart
              title="Teacher Account Status (Pie Chart)"
              subtitle="Active vs Suspended teachers"
              data={[
                { name: "Active", value: filteredTeachers.filter((tc) => tc.status !== "SUSPENDED").length },
                { name: "Suspended", value: filteredTeachers.filter((tc) => tc.status === "SUSPENDED").length },
              ]}
              colors={["#2563EB", "#EF4444"]}
            />
          </div>

          <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] dark:bg-[#18181C] border-b border-[#E2E8F0] dark:border-[#27272A] text-[#64748B]">
                <tr>
                  <th className="p-3.5 font-semibold">Teacher</th>
                  <th className="p-3.5 font-semibold">Email</th>
                  <th className="p-3.5 font-semibold">Institute</th>
                  <th className="p-3.5 font-semibold">Quizzes Created</th>
                  <th className="p-3.5 font-semibold">Status</th>
                  <th className="p-3.5 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#27272A]">
                {filteredTeachers.map((tc) => (
                  <tr key={tc.id}>
                    <td className="p-3.5 font-semibold">{tc.name}</td>
                    <td className="p-3.5 text-[#64748B]">{tc.email}</td>
                    <td className="p-3.5">{tc.organizationName}</td>
                    <td className="p-3.5 font-bold">{tc.quizzesCount}</td>
                    <td className="p-3.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          tc.status === "SUSPENDED"
                            ? "bg-red-50 text-red-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {tc.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() =>
                          handleUserStatus(tc.id, tc.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED")
                        }
                      >
                        {tc.status === "SUSPENDED" ? "Activate" : "Suspend"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        </div>
      )}

      {/* Tab 4: Institutes Management */}
      {activeTab === "orgs" && (
        <div className="space-y-3">
          {filteredOrgs.map((org) => (
            <Card key={org.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">{org.name}</h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      org.status === "APPROVED"
                        ? "bg-emerald-50 text-emerald-700"
                        : org.status === "REJECTED"
                        ? "bg-red-50 text-red-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {org.status}
                  </span>
                </div>
                <p className="text-xs text-[#64748B]">
                  {org.purpose || "Educational Institute"} • {org.quizzesCount || 0} Quizzes • {org.teachersCount || 0} Teachers
                </p>
              </div>

              <div className="flex items-center gap-2">
                {org.status !== "APPROVED" && (
                  <Button
                    size="sm"
                    className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700"
                    onClick={() => handleOrgStatus(org.id, "APPROVED")}
                  >
                    <Check className="h-3.5 w-3.5 mr-1" />
                    Approve
                  </Button>
                )}
                {org.status !== "REJECTED" && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs text-red-600 border-red-200 hover:bg-red-50"
                    onClick={() => handleOrgStatus(org.id, "REJECTED")}
                  >
                    <X className="h-3.5 w-3.5 mr-1" />
                    Reject
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Tab 5: Student & Platform Feedbacks */}
      {activeTab === "feedbacks" && (
        <div className="space-y-3">
          {(overview?.feedbacks || []).length === 0 ? (
            <Card className="p-10 text-center text-sm text-[#64748B]">
              No feedbacks submitted yet.
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(overview?.feedbacks || []).map((fb) => (
                <Card key={fb.id} className="p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-[#2563EB]" />
                      <span className="text-sm font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
                        {fb.name}
                      </span>
                      <span className="rounded-full bg-slate-100 dark:bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold text-[#64748B]">
                        {fb.role}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-amber-500">
                      {"★".repeat(fb.rating)}
                    </span>
                  </div>
                  <p className="text-xs text-[#475569] dark:text-[#A1A1AA]">{fb.message}</p>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 6: Admin Analytics (10 Charts & Pie Diagrams) */}
      {activeTab === "analytics" && overview && (
        <div className="space-y-6">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
            <BarChart3 className="h-4 w-4 text-[#F97316]" />
            <span>Platform-Wide Analytics (Graphs, Bar Diagrams & Pie Charts)</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <AnalyticsPieChart
              title="1. Student vs Teacher Breakdown (Pie)"
              data={[
                { name: "Students", value: overview.stats.totalStudents },
                { name: "Teachers", value: overview.stats.totalTeachers },
              ]}
              colors={["#2563EB", "#F97316"]}
            />
            <AnalyticsBarChart
              title="2. Top Students Avg Score (%)"
              data={overview.students.slice(0, 8).map((s) => ({
                student: s.name.split(" ")[0] || s.name,
                avgPercentage: s.avgPercentage,
              }))}
              xKey="student"
              yKey="avgPercentage"
              yLabel="Avg %"
              color="#2563EB"
            />
            <AnalyticsBarChart
              title="3. Quizzes Created per Teacher"
              data={overview.teachers.slice(0, 8).map((tc) => ({
                teacher: tc.name.split(" ")[0] || tc.name,
                quizzesCount: tc.quizzesCount,
              }))}
              xKey="teacher"
              yKey="quizzesCount"
              yLabel="Quizzes"
              color="#F97316"
            />
            <AnalyticsPieChart
              title="4. Pass vs Fail Distribution (Pie)"
              data={overview.charts.passFailDistribution}
              colors={["#10B981", "#EF4444"]}
            />
            <AnalyticsPieChart
              title="5. Approval vs Rejection (Pie)"
              data={overview.charts.approvalDistribution}
              colors={["#10B981", "#F59E0B", "#EF4444"]}
            />
            <AnalyticsDoughnutChart
              title="6. Live vs Upcoming vs Expired"
              data={overview.charts.scheduleDistribution}
              colors={["#10B981", "#F59E0B", "#64748B"]}
            />
            <AnalyticsLineChart
              title="7. Student Registrations"
              data={overview.charts.studentRegistrationTrends}
              xKey="date"
              yKey="count"
              color="#2563EB"
            />
            <AnalyticsLineChart
              title="8. Teacher Registrations"
              data={overview.charts.teacherRegistrationTrends}
              xKey="date"
              yKey="count"
              color="#F97316"
            />
            <AnalyticsBarChart
              title="9. Examination Attempts"
              data={overview.charts.attemptsTrends}
              xKey="date"
              yKey="count"
              color="#06B6D4"
            />
            <AnalyticsDoughnutChart
              title="10. Institute Status"
              data={overview.charts.instituteStats}
              colors={["#10B981", "#F59E0B", "#EF4444"]}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1120px] px-4 py-20 text-center text-[#475569]">
          Loading admin console...
        </div>
      }
    >
      <AdminContent />
    </Suspense>
  );
}
