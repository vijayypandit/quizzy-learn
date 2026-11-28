"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  FileText,
  CheckCircle2,
  Clock,
  PlayCircle,
  CalendarClock,
  AlertTriangle,
  Users,
  TrendingUp,
  Plus,
  ExternalLink,
  Copy,
  Edit3,
  BarChart3,
  Search,
  Download,
  Bell,
  XCircle,
  Printer,
  FileJson,
  X,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LiveCountdown, ApprovalBadge } from "@/components/quiz/live-countdown";
import {
  AnalyticsBarChart,
  AnalyticsDoughnutChart,
  AnalyticsLineChart,
  AnalyticsPieChart,
} from "@/components/analytics/charts";
import { formatQuizDate } from "@/lib/utils/date";
import { useToast } from "@/context/toast-context";

export interface TeacherDashboardPayload {
  stats: {
    totalCreated: number;
    approvedCount: number;
    pendingApprovalCount: number;
    liveCount: number;
    upcomingCount: number;
    expiredCount: number;
    totalParticipants: number;
    avgStudentPerformance: number;
  };
  quizzes: Array<{
    id: string;
    titleEn: string;
    subject: string;
    descriptionEn: string;
    durationMinutes: number;
    passingPercent: number;
    status: string;
    approvalStatus: "PENDING_APPROVAL" | "APPROVED" | "REJECTED";
    rejectionReason?: string | null;
    scheduleStatus: "LIVE" | "UPCOMING" | "EXPIRED";
    startAt?: string | null;
    endAt?: string | null;
    questions: unknown[];
    participationStats: {
      attempted: number;
      passed: number;
      failed: number;
      avgScore: number;
      highestScore: number;
      lowestScore: number;
    };
  }>;
  participation: Array<{
    attemptId: string;
    studentName: string;
    studentEmail: string;
    quizId: string;
    quizTitle: string;
    attemptDate: string;
    score: number;
    total: number;
    percentage: number;
    passed: boolean;
    timeSpentSeconds: number;
    reportUrl?: string;
  }>;
  charts: {
    creationTrends: Array<{ date: string; count: number }>;
    participationTrends: Array<{ date: string; attempts: number }>;
    passFailDistribution: Array<{ name: string; value: number }>;
    quizAvgScores: Array<{ quiz: string; avgScore: number }>;
    statusDistribution: Array<{ name: string; value: number }>;
    studentPerformanceComparison: Array<{ student: string; percentage: number }>;
  };
}

type QuizMgmtFilter =
  | "ALL"
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "LIVE"
  | "UPCOMING"
  | "EXPIRED"
  | "REJECTED";

export function TeacherDashboardView({
  data,
  onRefresh,
}: {
  data: TeacherDashboardPayload;
  onRefresh?: () => void;
}) {
  const { toast } = useToast();
  const [sectionTab, setSectionTab] = useState<"quizzes" | "participation" | "analytics">("quizzes");
  const [quizFilter, setQuizFilter] = useState<QuizMgmtFilter>("ALL");
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [togglingStatusId, setTogglingStatusId] = useState<string | null>(null);
  const [reportSearch, setReportSearch] = useState("");
  const [reportQuizFilter, setReportQuizFilter] = useState("ALL");
  const [reportStatusFilter, setReportStatusFilter] = useState<"ALL" | "PASS" | "FAIL">("ALL");
  const [reportViewMode, setReportViewMode] = useState<"attempts" | "quiz-summary">("attempts");
  const [dismissedNotifs, setDismissedNotifs] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("qm-dismissed-notifications");
      if (raw) setDismissedNotifs(JSON.parse(raw));
    } catch {}
  }, []);

  const approvalNotifications = data.quizzes
    .filter((q) => q.approvalStatus === "APPROVED" || q.approvalStatus === "REJECTED")
    .map((q) => ({
      key: `${q.id}:${q.approvalStatus}:${q.rejectionReason || ""}`,
      quizId: q.id,
      title: q.titleEn,
      approvalStatus: q.approvalStatus,
      rejectionReason: q.rejectionReason,
    }))
    .filter((n) => !dismissedNotifs.includes(n.key));

  const dismissNotification = (key: string) => {
    const next = [...dismissedNotifs, key];
    setDismissedNotifs(next);
    try {
      localStorage.setItem("qm-dismissed-notifications", JSON.stringify(next));
    } catch {}
  };

  const dismissAllNotifications = () => {
    const next = Array.from(new Set([...dismissedNotifs, ...approvalNotifications.map((n) => n.key)]));
    setDismissedNotifs(next);
    try {
      localStorage.setItem("qm-dismissed-notifications", JSON.stringify(next));
    } catch {}
  };

  const handleExportReportsJson = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      stats: data.stats,
      quizSummaries: data.quizzes.map((q) => ({
        id: q.id,
        title: q.titleEn,
        subject: q.subject,
        status: q.status,
        approvalStatus: q.approvalStatus,
        scheduleStatus: q.scheduleStatus,
        ...q.participationStats,
      })),
      studentAttempts: filteredParticipation,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "institute-full-report.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintReport = () => {
    window.print();
  };

  const filteredParticipation = data.participation.filter((p) => {
    const q = reportSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.studentName.toLowerCase().includes(q) ||
      p.studentEmail.toLowerCase().includes(q) ||
      p.quizTitle.toLowerCase().includes(q);
    const matchesQuiz = reportQuizFilter === "ALL" || p.quizId === reportQuizFilter;
    const matchesStatus =
      reportStatusFilter === "ALL" ||
      (reportStatusFilter === "PASS" && p.passed) ||
      (reportStatusFilter === "FAIL" && !p.passed);
    return matchesSearch && matchesQuiz && matchesStatus;
  });

  const reportPassRate =
    filteredParticipation.length > 0
      ? Math.round(
          (filteredParticipation.filter((p) => p.passed).length / filteredParticipation.length) * 100
        )
      : 0;
  const reportAvgScore =
    filteredParticipation.length > 0
      ? Math.round(
          (filteredParticipation.reduce((acc, p) => acc + p.percentage, 0) /
            filteredParticipation.length) *
            10
        ) / 10
      : 0;
  const reportAvgTime =
    filteredParticipation.length > 0
      ? Math.round(
          filteredParticipation.reduce((acc, p) => acc + p.timeSpentSeconds, 0) /
            filteredParticipation.length
        )
      : 0;

  const scoreBandDistribution = [
    { band: "0-39%", count: data.participation.filter((p) => p.percentage < 40).length },
    { band: "40-59%", count: data.participation.filter((p) => p.percentage >= 40 && p.percentage < 60).length },
    { band: "60-79%", count: data.participation.filter((p) => p.percentage >= 60 && p.percentage < 80).length },
    { band: "80-100%", count: data.participation.filter((p) => p.percentage >= 80).length },
  ];

  const subjectCounts = new Map<string, number>();
  data.quizzes.forEach((q) => {
    subjectCounts.set(q.subject || "General", (subjectCounts.get(q.subject || "General") || 0) + 1);
  });
  const subjectDistribution = Array.from(subjectCounts.entries()).map(([name, value]) => ({
    name,
    value,
  }));

  const handleExportReportsCsv = () => {
    const headers = ["Student Name", "Email", "Quiz", "Attempt Date", "Score", "Total", "Percentage", "Status", "Time (s)"];
    const rows = filteredParticipation.map((p) => [
      `"${(p.studentName || "").replace(/"/g, '""')}"`,
      `"${(p.studentEmail || "").replace(/"/g, '""')}"`,
      `"${(p.quizTitle || "").replace(/"/g, '""')}"`,
      `"${formatQuizDate(p.attemptDate)}"`,
      p.score,
      p.total,
      `${p.percentage}%`,
      p.passed ? "PASS" : "FAIL",
      p.timeSpentSeconds,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "student-attempt-reports.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const statCards = [
    { label: "Total Created", value: data.stats.totalCreated, icon: FileText, color: "text-[#2563EB] bg-blue-50 dark:bg-blue-950/40" },
    { label: "Approved Quizzes", value: data.stats.approvedCount, icon: CheckCircle2, color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40" },
    { label: "Pending Approval", value: data.stats.pendingApprovalCount, icon: Clock, color: "text-amber-600 bg-amber-50 dark:bg-amber-950/40" },
    { label: "Live Quizzes", value: data.stats.liveCount, icon: PlayCircle, color: "text-green-600 bg-green-50 dark:bg-green-950/40" },
    { label: "Upcoming", value: data.stats.upcomingCount, icon: CalendarClock, color: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40" },
    { label: "Expired", value: data.stats.expiredCount, icon: AlertTriangle, color: "text-slate-600 bg-slate-100 dark:bg-slate-800" },
    { label: "Participants", value: data.stats.totalParticipants, icon: Users, color: "text-[#F97316] bg-orange-50 dark:bg-orange-950/40" },
    { label: "Avg Performance", value: `${data.stats.avgStudentPerformance}%`, icon: TrendingUp, color: "text-purple-600 bg-purple-50 dark:bg-purple-950/40" },
  ];

  const filteredQuizzes = data.quizzes.filter((q) => {
    if (quizFilter === "ALL") return true;
    if (quizFilter === "DRAFT") return q.status === "DRAFT";
    if (quizFilter === "PENDING_APPROVAL") return q.approvalStatus === "PENDING_APPROVAL";
    if (quizFilter === "APPROVED") return q.approvalStatus === "APPROVED";
    if (quizFilter === "REJECTED") return q.approvalStatus === "REJECTED";
    if (quizFilter === "LIVE") return q.status === "PUBLISHED" && q.approvalStatus === "APPROVED" && q.scheduleStatus === "LIVE";
    if (quizFilter === "UPCOMING") return q.scheduleStatus === "UPCOMING";
    if (quizFilter === "EXPIRED") return q.scheduleStatus === "EXPIRED";
    return true;
  });

  const handleTogglePublishStatus = async (
    quiz: TeacherDashboardPayload["quizzes"][number],
    nextStatus: "PUBLISHED" | "DRAFT"
  ) => {
    setTogglingStatusId(quiz.id);
    try {
      const res = await fetch(`/api/quizzes/${quiz.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        toast(
          nextStatus === "PUBLISHED"
            ? "Quiz published! Submitted for review / live availability."
            : "Quiz moved to Unlisted / Draft."
        );
        onRefresh?.();
      } else {
        const err = await res.json().catch(() => ({}));
        toast(err.error || "Could not update quiz status", "error");
      }
    } catch {
      toast("Network error while updating status", "error");
    } finally {
      setTogglingStatusId(null);
    }
  };

  const handleDuplicate = async (quiz: TeacherDashboardPayload["quizzes"][number]) => {
    setDuplicatingId(quiz.id);
    try {
      const res = await fetch("/api/quizzes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titleEn: `${quiz.titleEn} (Copy)`,
          descriptionEn: quiz.descriptionEn || "Duplicated assessment",
          subject: quiz.subject,
          language: "EN",
          durationMinutes: quiz.durationMinutes,
          passingPercent: quiz.passingPercent,
          status: "DRAFT",
          questions: quiz.questions,
        }),
      });
      if (res.ok) {
        toast("Quiz duplicated as Draft!");
        onRefresh?.();
      } else {
        toast("Could not duplicate quiz", "error");
      }
    } catch {
      toast("Network error while duplicating quiz", "error");
    } finally {
      setDuplicatingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Creator Approval / Rejection Notifications */}
      {approvalNotifications.length > 0 && (
        <Card className="p-4 border-[#FED7AA] dark:border-[#27272A] bg-gradient-to-r from-orange-50/70 via-white to-blue-50/50 dark:from-[#18181B] dark:to-[#121215]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F97316] text-white">
                <Bell className="h-3.5 w-3.5" />
              </div>
              <span className="text-xs font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
                Admin Review Notifications ({approvalNotifications.length})
              </span>
            </div>
            <button
              onClick={dismissAllNotifications}
              className="text-[11px] font-semibold text-[#64748B] hover:text-[#0F2A5C] dark:hover:text-white"
            >
              Mark all read
            </button>
          </div>
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {approvalNotifications.map((n) => (
              <div
                key={n.key}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs ${
                  n.approvalStatus === "APPROVED"
                    ? "bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-900 dark:text-emerald-200"
                    : "bg-red-50/80 dark:bg-red-950/30 border-red-200 dark:border-red-900 text-red-900 dark:text-red-200"
                }`}
              >
                <div className="flex items-start gap-2">
                  {n.approvalStatus === "APPROVED" ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="font-semibold">
                      Quiz &ldquo;{n.title}&rdquo; was{" "}
                      <span className="uppercase">{n.approvalStatus}</span> by Admin.
                    </p>
                    {n.approvalStatus === "REJECTED" && n.rejectionReason && (
                      <p className="text-[11px] opacity-90 mt-0.5">
                        Reason: {n.rejectionReason}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {n.approvalStatus === "REJECTED" && (
                    <Link href={`/create-quiz?edit=${n.quizId}`}>
                      <Button size="sm" variant="outline" className="h-7 text-[11px]">
                        Edit & Resubmit
                      </Button>
                    </Link>
                  )}
                  <button
                    onClick={() => dismissNotification(n.key)}
                    className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/10"
                    aria-label="Dismiss notification"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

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

      {/* Main Section Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#27272A] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "quizzes" as const, label: `Quiz Management (${data.quizzes.length})` },
            { id: "participation" as const, label: `Student Reports (${data.participation.length})` },
            { id: "analytics" as const, label: "Detailed Analytics (8 Charts)" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSectionTab(tab.id)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                sectionTab === tab.id
                  ? "bg-[#2563EB] text-white shadow-sm"
                  : "bg-white dark:bg-[#18181B] text-[#475569] dark:text-[#A1A1AA] border border-[#E2E8F0] dark:border-[#27272A]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <Link href="/create-quiz">
          <Button size="sm" className="text-xs">
            <Plus className="h-3.5 w-3.5 mr-1" />
            Create Quiz (Up to 30 Qs)
          </Button>
        </Link>
      </div>

      {/* Section 1: Quiz Management */}
      {sectionTab === "quizzes" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "ALL", label: "All Quizzes" },
                { id: "DRAFT", label: "Unlisted / Drafts" },
                { id: "PENDING_APPROVAL", label: "Pending Approval" },
                { id: "APPROVED", label: "Approved" },
                { id: "LIVE", label: "Live" },
                { id: "UPCOMING", label: "Upcoming" },
                { id: "EXPIRED", label: "Expired" },
                { id: "REJECTED", label: "Rejected" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                onClick={() => setQuizFilter(f.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                  quizFilter === f.id
                    ? "bg-[#F97316] text-white"
                    : "bg-[#F1F5F9] dark:bg-[#18181B] text-[#475569] dark:text-[#A1A1AA]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredQuizzes.length === 0 ? (
            <Card className="p-10 text-center text-sm text-[#64748B]">
              No quizzes in this category.
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredQuizzes.map((q) => (
                <Card key={q.id} className="p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-blue-50 dark:bg-blue-950/40 px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB]">
                          {q.subject}
                        </span>
                        <ApprovalBadge status={q.approvalStatus} />
                        {q.status === "DRAFT" && (
                          <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                            Unlisted / Draft
                          </span>
                        )}
                      </div>
                      <LiveCountdown startAt={q.startAt} endAt={q.endAt} />
                    </div>

                    <h3 className="text-base font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
                      {q.titleEn}
                    </h3>

                    {q.approvalStatus === "REJECTED" && q.rejectionReason && (
                      <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 p-2.5 text-xs text-red-700 dark:text-red-300">
                        <strong>Rejection Reason:</strong> {q.rejectionReason}
                      </div>
                    )}

                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 rounded-xl bg-[#F8FAFC] dark:bg-[#18181C] p-2.5 text-[11px] text-center">
                      <div>
                        <span className="text-[#64748B] block">Attempted</span>
                        <strong>{q.participationStats.attempted}</strong>
                      </div>
                      <div>
                        <span className="text-[#64748B] block">Passed</span>
                        <strong className="text-emerald-600">{q.participationStats.passed}</strong>
                      </div>
                      <div>
                        <span className="text-[#64748B] block">Failed</span>
                        <strong className="text-red-600">{q.participationStats.failed}</strong>
                      </div>
                      <div>
                        <span className="text-[#64748B] block">Avg</span>
                        <strong>{q.participationStats.avgScore}%</strong>
                      </div>
                      <div>
                        <span className="text-[#64748B] block">High</span>
                        <strong>{q.participationStats.highestScore}%</strong>
                      </div>
                      <div>
                        <span className="text-[#64748B] block">Low</span>
                        <strong>{q.participationStats.lowestScore}%</strong>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E2E8F0] dark:border-[#27272A]">
                    <span className="text-[11px] text-[#64748B]">
                      {q.questions?.length || 0} Qs • {q.durationMinutes}m • Pass {q.passingPercent}%
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {q.status === "DRAFT" ? (
                        <Button
                          size="sm"
                          className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                          disabled={togglingStatusId === q.id}
                          onClick={() => handleTogglePublishStatus(q, "PUBLISHED")}
                        >
                          {togglingStatusId === q.id ? "Publishing..." : "Publish Now"}
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs"
                          disabled={togglingStatusId === q.id}
                          onClick={() => handleTogglePublishStatus(q, "DRAFT")}
                        >
                          {togglingStatusId === q.id ? "Updating..." : "Move to Unlisted"}
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs"
                        disabled={duplicatingId === q.id}
                        onClick={() => handleDuplicate(q)}
                      >
                        <Copy className="h-3 w-3 mr-1" />
                        {duplicatingId === q.id ? "Copying..." : "Duplicate"}
                      </Button>
                      <Link href={`/create-quiz?edit=${q.id}`}>
                        <Button size="sm" variant="outline" className="h-8 text-xs">
                          <Edit3 className="h-3 w-3 mr-1" />
                          Edit
                        </Button>
                      </Link>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Section 2: Detailed Student Attempt Reports & All Report Formats */}
      {sectionTab === "participation" && (
        <div className="space-y-4">
          {/* Report View Switcher + Export Formats (CSV, JSON, Print/PDF) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-[#E2E8F0] dark:border-[#27272A] p-1 bg-white dark:bg-[#18181B]">
              <button
                onClick={() => setReportViewMode("attempts")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  reportViewMode === "attempts"
                    ? "bg-[#2563EB] text-white"
                    : "text-[#64748B] hover:text-[#0F2A5C]"
                }`}
              >
                Student Attempt Report ({filteredParticipation.length})
              </button>
              <button
                onClick={() => setReportViewMode("quiz-summary")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  reportViewMode === "quiz-summary"
                    ? "bg-[#2563EB] text-white"
                    : "text-[#64748B] hover:text-[#0F2A5C]"
                }`}
              >
                Quiz-Wise Summary Report ({data.quizzes.length})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                className="h-8 text-xs"
                disabled={filteredParticipation.length === 0}
                onClick={handleExportReportsCsv}
              >
                <Download className="h-3.5 w-3.5 mr-1" />
                Export CSV
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-8 text-xs"
                onClick={handleExportReportsJson}
              >
                <FileJson className="h-3.5 w-3.5 mr-1" />
                Export JSON
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-8 text-xs"
                onClick={handlePrintReport}
              >
                <Printer className="h-3.5 w-3.5 mr-1" />
                Print / PDF
              </Button>
            </div>
          </div>

          {/* Summary Pills + Filters */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-blue-50 dark:bg-blue-950/40 px-3 py-1 font-semibold text-[#2563EB]">
                Attempts: {filteredParticipation.length}
              </span>
              <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 font-semibold text-emerald-700 dark:text-emerald-300">
                Pass Rate: {reportPassRate}%
              </span>
              <span className="rounded-full bg-orange-50 dark:bg-orange-950/40 px-3 py-1 font-semibold text-[#EA580C]">
                Avg Score: {reportAvgScore}%
              </span>
              <span className="rounded-full bg-slate-100 dark:bg-zinc-800 px-3 py-1 font-semibold text-[#475569] dark:text-[#A1A1AA]">
                Avg Time: {Math.floor(reportAvgTime / 60)}m {reportAvgTime % 60}s
              </span>
            </div>

            {reportViewMode === "attempts" && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={reportSearch}
                    onChange={(e) => setReportSearch(e.target.value)}
                    placeholder="Search student or quiz..."
                    className="h-8 pl-8 text-xs w-48"
                  />
                </div>
                <select
                  value={reportQuizFilter}
                  onChange={(e) => setReportQuizFilter(e.target.value)}
                  className="h-8 rounded-lg border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#18181B] px-2.5 text-xs text-[#0F2A5C] dark:text-[#FAFAFA]"
                >
                  <option value="ALL">All Quizzes</option>
                  {data.quizzes.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.titleEn}
                    </option>
                  ))}
                </select>
                <select
                  value={reportStatusFilter}
                  onChange={(e) => setReportStatusFilter(e.target.value as "ALL" | "PASS" | "FAIL")}
                  className="h-8 rounded-lg border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#18181B] px-2.5 text-xs text-[#0F2A5C] dark:text-[#FAFAFA]"
                >
                  <option value="ALL">All Results</option>
                  <option value="PASS">Passed Only</option>
                  <option value="FAIL">Failed Only</option>
                </select>
              </div>
            )}
          </div>

          {reportViewMode === "quiz-summary" ? (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] dark:bg-[#18181C] border-b border-[#E2E8F0] dark:border-[#27272A] text-[#64748B]">
                    <tr>
                      <th className="p-3.5 font-semibold">Quiz Title</th>
                      <th className="p-3.5 font-semibold">Subject</th>
                      <th className="p-3.5 font-semibold">Approval</th>
                      <th className="p-3.5 font-semibold">Attempted</th>
                      <th className="p-3.5 font-semibold">Passed</th>
                      <th className="p-3.5 font-semibold">Failed</th>
                      <th className="p-3.5 font-semibold">Avg Score</th>
                      <th className="p-3.5 font-semibold">High / Low</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#27272A]">
                    {data.quizzes.map((q) => (
                      <tr key={q.id} className="hover:bg-[#F8FAFC]/60 dark:hover:bg-[#18181B]/60">
                        <td className="p-3.5 font-semibold text-[#0F2A5C] dark:text-[#FAFAFA]">
                          {q.titleEn}
                        </td>
                        <td className="p-3.5 text-[#64748B]">{q.subject}</td>
                        <td className="p-3.5">
                          <ApprovalBadge status={q.approvalStatus} />
                        </td>
                        <td className="p-3.5 font-semibold">{q.participationStats.attempted}</td>
                        <td className="p-3.5 text-emerald-600 font-semibold">{q.participationStats.passed}</td>
                        <td className="p-3.5 text-red-600 font-semibold">{q.participationStats.failed}</td>
                        <td className="p-3.5 font-bold text-[#2563EB]">{q.participationStats.avgScore}%</td>
                        <td className="p-3.5 text-[#64748B]">
                          {q.participationStats.highestScore}% / {q.participationStats.lowestScore}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : (
          <Card className="overflow-hidden">
            {filteredParticipation.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#64748B]">
                No student attempts match the current filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] dark:bg-[#18181C] border-b border-[#E2E8F0] dark:border-[#27272A] text-[#64748B]">
                    <tr>
                      <th className="p-3.5 font-semibold">Student Name</th>
                      <th className="p-3.5 font-semibold">Email</th>
                      <th className="p-3.5 font-semibold">Quiz</th>
                      <th className="p-3.5 font-semibold">Attempt Date</th>
                      <th className="p-3.5 font-semibold">Marks</th>
                      <th className="p-3.5 font-semibold">Percentage</th>
                      <th className="p-3.5 font-semibold">Status</th>
                      <th className="p-3.5 font-semibold">Time</th>
                      <th className="p-3.5 font-semibold text-right">Detailed Report</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#27272A]">
                    {filteredParticipation.map((p) => (
                      <tr key={p.attemptId} className="hover:bg-[#F8FAFC]/60 dark:hover:bg-[#18181B]/60">
                        <td className="p-3.5 font-semibold text-[#0F2A5C] dark:text-[#FAFAFA]">
                          {p.studentName}
                        </td>
                        <td className="p-3.5 text-[#64748B]">{p.studentEmail}</td>
                        <td className="p-3.5 font-medium">{p.quizTitle}</td>
                        <td className="p-3.5 text-[#64748B]">{formatQuizDate(p.attemptDate)}</td>
                        <td className="p-3.5 font-semibold">
                          {p.score} / {p.total}
                        </td>
                        <td className="p-3.5 font-bold text-[#2563EB]">{p.percentage}%</td>
                        <td className="p-3.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              p.passed
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-red-50 text-red-700"
                            }`}
                          >
                            {p.passed ? "PASS" : "FAIL"}
                          </span>
                        </td>
                        <td className="p-3.5 text-[#64748B]">
                          {Math.floor(p.timeSpentSeconds / 60)}m {p.timeSpentSeconds % 60}s
                        </td>
                        <td className="p-3.5 text-right">
                          <Link href={p.reportUrl || "/dashboard"}>
                            <Button size="sm" variant="outline" className="h-7 text-xs">
                              View Report
                              <ExternalLink className="h-3 w-3 ml-1" />
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
          )}
        </div>
      )}

      {/* Section 3: Teacher Analytics (8 Interactive Charts & Pie Diagrams) */}
      {sectionTab === "analytics" && (
        <div className="space-y-6">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
            <BarChart3 className="h-4 w-4 text-[#F97316]" />
            <span>Teacher & Institute Analytics (Graphs & Pie Charts)</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnalyticsLineChart
              title="1. Quiz Creation Trends"
              data={data.charts.creationTrends}
              xKey="date"
              yKey="count"
              yLabel="Quizzes Created"
            />
            <AnalyticsLineChart
              title="2. Student Participation Trends"
              data={data.charts.participationTrends}
              xKey="date"
              yKey="attempts"
              yLabel="Attempts"
              color="#2563EB"
            />
            <AnalyticsPieChart
              title="3. Pass vs Fail Pie Chart"
              data={data.charts.passFailDistribution}
              colors={["#10B981", "#EF4444"]}
            />
            <AnalyticsBarChart
              title="4. Quiz-wise Average Scores"
              data={data.charts.quizAvgScores}
              xKey="quiz"
              yKey="avgScore"
              yLabel="Avg %"
            />
            <AnalyticsBarChart
              title="5. Student Performance Comparison"
              data={data.charts.studentPerformanceComparison}
              xKey="student"
              yKey="percentage"
              yLabel="Score %"
              color="#F97316"
            />
            <AnalyticsDoughnutChart
              title="6. Live vs Upcoming vs Expired"
              data={data.charts.statusDistribution}
              colors={["#10B981", "#F59E0B", "#64748B"]}
            />
            <AnalyticsBarChart
              title="7. Score Distribution Bands"
              subtitle="Student counts across percentage tiers"
              data={scoreBandDistribution}
              xKey="band"
              yKey="count"
              yLabel="Students"
              color="#8B5CF6"
            />
            <AnalyticsPieChart
              title="8. Quizzes by Subject (Pie Chart)"
              subtitle="Subject-wise assessment breakdown"
              data={subjectDistribution}
            />
          </div>
        </div>
      )}
    </div>
  );
}
