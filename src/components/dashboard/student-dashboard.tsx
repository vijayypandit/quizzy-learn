"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Award,
  TrendingUp,
  CheckCircle2,
  XCircle,
  Trophy,
  Clock,
  ExternalLink,
  ArrowRight,
  BarChart3,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LiveCountdown, ApprovalBadge } from "@/components/quiz/live-countdown";
import {
  AnalyticsBarChart,
  AnalyticsDoughnutChart,
  AnalyticsLineChart,
} from "@/components/analytics/charts";
import { formatQuizDate } from "@/lib/utils/date";

export interface StudentDashboardPayload {
  stats: {
    totalAttempted: number;
    totalPassed: number;
    totalFailed: number;
    avgScore: number;
    highestScore: number;
    availableQuizzesCount: number;
  };
  availableQuizzes: Array<{
    id: string;
    titleEn: string;
    subject: string;
    descriptionEn: string;
    totalQuestions: number;
    maxMarks: number;
    passingPercent: number;
    durationMinutes: number;
    startAt?: string | null;
    endAt?: string | null;
    scheduleStatus: "LIVE" | "UPCOMING" | "EXPIRED";
    displayStatus: "LIVE" | "UPCOMING" | "EXPIRED" | "COMPLETED";
    approvalStatus?: string;
    organizationName?: string | null;
  }>;
  attempts: Array<{
    id: string;
    quizId: string;
    quizTitleEn: string;
    subject: string;
    score: number;
    total: number;
    percentage: number;
    passed: boolean;
    timeSpentSeconds: number;
    finishedAt: string;
  }>;
  certificates: Array<{
    id: string;
    quizTitle: string;
    certificateCode: string;
    issuedAt: string;
    score: number;
    total: number;
  }>;
  charts: {
    performanceOverTime: Array<{ date: string; quizTitle: string; percentage: number }>;
    passFailDistribution: Array<{ name: string; value: number }>;
    subjectPerformance: Array<{ subject: string; avgPercentage: number }>;
  };
}

export function StudentDashboardView({ data }: { data: StudentDashboardPayload }) {
  const [activeTab, setActiveTab] = useState<"available" | "history" | "analytics" | "certificates">("available");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "LIVE" | "UPCOMING" | "COMPLETED" | "EXPIRED">("ALL");

  const filteredQuizzes = data.availableQuizzes.filter((q) =>
    statusFilter === "ALL" ? true : q.displayStatus === statusFilter
  );

  const statCards = [
    { label: "Total Attempted", value: data.stats.totalAttempted, icon: BookOpen, color: "text-[#2563EB] bg-blue-50 dark:bg-blue-950/40" },
    { label: "Quizzes Passed", value: data.stats.totalPassed, icon: CheckCircle2, color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40" },
    { label: "Quizzes Failed", value: data.stats.totalFailed, icon: XCircle, color: "text-red-600 bg-red-50 dark:bg-red-950/40" },
    { label: "Average Score", value: `${data.stats.avgScore}%`, icon: TrendingUp, color: "text-[#F97316] bg-orange-50 dark:bg-orange-950/40" },
    { label: "Highest Score", value: `${data.stats.highestScore}%`, icon: Trophy, color: "text-amber-600 bg-amber-50 dark:bg-amber-950/40" },
    { label: "Available Quizzes", value: data.stats.availableQuizzesCount, icon: Clock, color: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40" },
  ];

  return (
    <div className="space-y-8">
      {/* 6 Statistical Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="p-4 flex flex-col justify-between gap-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${s.color}`}>
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-[#64748B] dark:text-[#A1A1AA]">{s.label}</p>
                <p className="text-xl font-extrabold text-[#0F2A5C] dark:text-[#FAFAFA] mt-0.5">{s.value}</p>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E2E8F0] dark:border-[#27272A] pb-3">
        {[
          { id: "available" as const, label: `Available Quizzes (${data.availableQuizzes.length})` },
          { id: "history" as const, label: `Attempt History (${data.attempts.length})` },
          { id: "analytics" as const, label: "Performance Analytics" },
          { id: "certificates" as const, label: `Certificates (${data.certificates.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              activeTab === tab.id
                ? "bg-[#2563EB] text-white shadow-sm"
                : "bg-white dark:bg-[#18181B] text-[#475569] dark:text-[#A1A1AA] border border-[#E2E8F0] dark:border-[#27272A] hover:bg-[#F8FAFC]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Available Quizzes */}
      {activeTab === "available" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(["ALL", "LIVE", "UPCOMING", "COMPLETED", "EXPIRED"] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                  statusFilter === st
                    ? "bg-[#F97316] text-white"
                    : "bg-[#F1F5F9] dark:bg-[#18181B] text-[#475569] dark:text-[#A1A1AA] hover:bg-[#E2E8F0]"
                }`}
              >
                {st === "ALL" ? "All" : st.charAt(0) + st.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          {filteredQuizzes.length === 0 ? (
            <Card className="p-10 text-center text-sm text-[#64748B]">
              No quizzes match this status filter.
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredQuizzes.map((q) => {
                const passingMarks = Math.ceil((q.maxMarks * q.passingPercent) / 100);
                return (
                  <Card key={q.id} className="p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-blue-50 dark:bg-blue-950/40 px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB] dark:text-blue-300">
                          {q.subject}
                        </span>
                        <LiveCountdown startAt={q.startAt} endAt={q.endAt} />
                      </div>
                      <h3 className="text-base font-bold text-[#0F2A5C] dark:text-[#FAFAFA] line-clamp-2">
                        {q.titleEn}
                      </h3>
                      <p className="text-xs text-[#64748B] dark:text-[#A1A1AA] line-clamp-2">
                        {q.descriptionEn}
                      </p>

                      <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F8FAFC] dark:bg-[#18181C] p-2.5 text-[11px]">
                        <div>
                          <span className="text-[#64748B]">Questions:</span>{" "}
                          <strong className="text-[#0F2A5C] dark:text-white">{q.totalQuestions}</strong>
                        </div>
                        <div>
                          <span className="text-[#64748B]">Max Marks:</span>{" "}
                          <strong className="text-[#0F2A5C] dark:text-white">{q.maxMarks}</strong>
                        </div>
                        <div>
                          <span className="text-[#64748B]">Passing:</span>{" "}
                          <strong className="text-emerald-600">{passingMarks} ({q.passingPercent}%)</strong>
                        </div>
                        <div>
                          <span className="text-[#64748B]">Duration:</span>{" "}
                          <strong className="text-[#0F2A5C] dark:text-white">{q.durationMinutes}m</strong>
                        </div>
                      </div>

                      {q.startAt && (
                        <p className="text-[11px] text-[#64748B]">
                          Start: {formatQuizDate(q.startAt)}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-[#E2E8F0] dark:border-[#27272A]">
                      <ApprovalBadge status={q.approvalStatus} />
                      {q.scheduleStatus === "LIVE" ? (
                        <Link href={`/quiz/${q.id}`}>
                          <Button size="sm" className="h-8 text-xs">
                            {q.displayStatus === "COMPLETED" ? "Retake Quiz" : "Start Quiz"}
                            <ArrowRight className="h-3.5 w-3.5 ml-1" />
                          </Button>
                        </Link>
                      ) : (
                        <Button size="sm" variant="outline" disabled className="h-8 text-xs">
                          {q.scheduleStatus === "UPCOMING" ? "Upcoming" : "Expired"}
                        </Button>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Attempted Quiz History */}
      {activeTab === "history" && (
        <Card className="overflow-hidden">
          {data.attempts.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-[#64748B]">You haven&apos;t attempted any quizzes yet.</p>
              <Link href="/marketplace">
                <Button size="sm">Browse Quizzes</Button>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] dark:bg-[#18181C] border-b border-[#E2E8F0] dark:border-[#27272A] text-[#64748B]">
                  <tr>
                    <th className="p-3.5 font-semibold">Quiz Name</th>
                    <th className="p-3.5 font-semibold">Attempt Date</th>
                    <th className="p-3.5 font-semibold">Marks</th>
                    <th className="p-3.5 font-semibold">Percentage</th>
                    <th className="p-3.5 font-semibold">Status</th>
                    <th className="p-3.5 font-semibold">Time Taken</th>
                    <th className="p-3.5 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#27272A]">
                  {data.attempts.map((a) => (
                    <tr key={a.id} className="hover:bg-[#F8FAFC]/60 dark:hover:bg-[#18181B]/60">
                      <td className="p-3.5 font-semibold text-[#0F2A5C] dark:text-[#FAFAFA]">
                        {a.quizTitleEn}
                      </td>
                      <td className="p-3.5 text-[#64748B]">{formatQuizDate(a.finishedAt)}</td>
                      <td className="p-3.5 font-semibold">
                        {a.score} / {a.total}
                      </td>
                      <td className="p-3.5 font-bold text-[#2563EB]">{a.percentage}%</td>
                      <td className="p-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            a.passed
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                              : "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300"
                          }`}
                        >
                          {a.passed ? "PASS" : "FAIL"}
                        </span>
                      </td>
                      <td className="p-3.5 text-[#64748B]">
                        {Math.floor(a.timeSpentSeconds / 60)}m {a.timeSpentSeconds % 60}s
                      </td>
                      <td className="p-3.5 text-right">
                        <Link href={`/result/${a.id}`}>
                          <Button size="sm" variant="outline" className="h-7 text-xs">
                            View Result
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

      {/* Tab 3: Student Analytics */}
      {activeTab === "analytics" && (
        <div className="space-y-6">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
            <BarChart3 className="h-4 w-4 text-[#F97316]" />
            <span>Your Learning Progress & Subject Mastery</span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <AnalyticsLineChart
              title="Performance Over Time"
              subtitle="Percentage score trend across attempts"
              data={data.charts.performanceOverTime}
              xKey="date"
              yKey="percentage"
              yLabel="Score %"
              emptyText="Complete a quiz to view your score trend."
            />
            <AnalyticsDoughnutChart
              title="Pass vs Fail Distribution"
              subtitle="Overall examination outcome"
              data={data.charts.passFailDistribution}
              colors={["#10B981", "#EF4444"]}
              emptyText="No quiz attempts recorded yet."
            />
            <AnalyticsBarChart
              title="Subject-wise Performance"
              subtitle="Average percentage by subject"
              data={data.charts.subjectPerformance}
              xKey="subject"
              yKey="avgPercentage"
              yLabel="Avg %"
              emptyText="Attempt quizzes across subjects to compare."
            />
          </div>
        </div>
      )}

      {/* Tab 4: Certificates */}
      {activeTab === "certificates" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {data.certificates.length === 0 ? (
            <Card className="col-span-full p-10 text-center text-sm text-[#64748B]">
              Pass an eligible quiz to earn a verified certificate.
            </Card>
          ) : (
            data.certificates.map((cert) => (
              <Card key={cert.id} className="p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-emerald-600 text-xs font-bold">
                    <Award className="h-4 w-4" />
                    <span>{cert.certificateCode}</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
                    {cert.quizTitle}
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Score: {cert.score} / {cert.total} • Issued {formatQuizDate(cert.issuedAt)}
                  </p>
                </div>
                <Link href={`/certificate/${cert.id}`}>
                  <Button size="sm" variant="outline" className="w-full text-xs">
                    View & Download PDF
                    <ExternalLink className="h-3.5 w-3.5 ml-1.5" />
                  </Button>
                </Link>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
}
