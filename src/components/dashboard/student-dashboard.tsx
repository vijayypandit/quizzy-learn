"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Award,
  TrendingUp,
  CheckCircle2,
  XCircle,
  Trophy,
  ExternalLink,
  ArrowRight,
  BarChart3,
  History,
  ChevronDown,
  ChevronUp,
  MinusCircle,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
    studentName?: string;
    studentEmail?: string;
    quizId: string;
    quizTitleEn: string;
    subject: string;
    score: number;
    total: number;
    percentage: number;
    passed: boolean;
    timeSpentSeconds: number;
    finishedAt: string;
    reportUrl?: string;
    answers?: Array<{
      questionId: string;
      questionTextEn: string;
      selectedIndex: number | null;
      selectedOptionText?: string | null;
      correctIndex: number;
      correctOptionText?: string;
      isCorrect: boolean;
      marksAwarded: number;
      explanation?: string;
    }>;
  }>;
  certificates: Array<{
    id: string;
    recipientName?: string;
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
  const [activeTab, setActiveTab] = useState<"analytics" | "history" | "certificates">("analytics");
  const [expandedAttemptId, setExpandedAttemptId] = useState<string | null>(null);
  const showStudentColumn = data.attempts.some((a) => Boolean(a.studentName));

  const statCards = [
    { label: "Total Attempted", value: data.stats.totalAttempted, icon: BookOpen, color: "text-[#2563EB] bg-blue-50 dark:bg-blue-950/40" },
    { label: "Quizzes Passed", value: data.stats.totalPassed, icon: CheckCircle2, color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40" },
    { label: "Quizzes Failed", value: data.stats.totalFailed, icon: XCircle, color: "text-red-600 bg-red-50 dark:bg-red-950/40" },
    { label: "Average Score", value: `${data.stats.avgScore}%`, icon: TrendingUp, color: "text-[#F97316] bg-orange-50 dark:bg-orange-950/40" },
    { label: "Highest Score", value: `${data.stats.highestScore}%`, icon: Trophy, color: "text-amber-600 bg-amber-50 dark:bg-amber-950/40" },
    { label: "Certificates", value: data.certificates.length, icon: Award, color: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40" },
  ];

  return (
    <div className="space-y-6">
      {/* 6 Minimal Statistical Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="p-4 flex flex-col justify-between gap-2.5">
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

      {/* Minimal Navigation Tabs + Quick Marketplace CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#27272A] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "analytics" as const, label: "Performance Analytics", icon: BarChart3 },
            { id: "history" as const, label: `Attempt History (${data.attempts.length})`, icon: History },
            { id: "certificates" as const, label: `Certificates (${data.certificates.length})`, icon: Award },
          ].map((tab) => {
            const TabIcon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                  activeTab === tab.id
                    ? "bg-[#2563EB] text-white shadow-sm"
                    : "bg-white dark:bg-[#18181B] text-[#475569] dark:text-[#A1A1AA] border border-[#E2E8F0] dark:border-[#27272A] hover:bg-[#F8FAFC]"
                }`}
              >
                <TabIcon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <Link href="/marketplace">
          <Button size="sm" variant="outline" className="text-xs">
            Explore Quizzes in Marketplace
            <ArrowRight className="h-3.5 w-3.5 ml-1" />
          </Button>
        </Link>
      </div>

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
                      {showStudentColumn && <th className="p-3.5 font-semibold">Student</th>}
                    <th className="p-3.5 font-semibold">Attempt Date</th>
                    <th className="p-3.5 font-semibold">Marks</th>
                    <th className="p-3.5 font-semibold">Percentage</th>
                    <th className="p-3.5 font-semibold">Status</th>
                    <th className="p-3.5 font-semibold">Time Taken</th>
                    <th className="p-3.5 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#27272A]">
                  {data.attempts.map((a) => {
                    const isExpanded = expandedAttemptId === a.id;
                    const ansList = a.answers || [];
                    return (
                      <Fragment key={a.id}>
                        <tr className="hover:bg-[#F8FAFC]/60 dark:hover:bg-[#18181B]/60">
                          <td className="p-3.5 font-semibold text-[#0F2A5C] dark:text-[#FAFAFA]">
                            {a.quizTitleEn}
                          </td>
                          {showStudentColumn && (
                            <td className="p-3.5">
                              <p className="font-semibold text-[#0F2A5C] dark:text-[#FAFAFA]">
                                {a.studentName || "Student"}
                              </p>
                              {a.studentEmail && (
                                <p className="text-[11px] text-[#64748B]">{a.studentEmail}</p>
                              )}
                            </td>
                          )}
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
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs"
                                onClick={() =>
                                  setExpandedAttemptId(isExpanded ? null : a.id)
                                }
                              >
                                {isExpanded ? "Hide Questions" : `Review (${ansList.length})`}
                                {isExpanded ? (
                                  <ChevronUp className="h-3 w-3 ml-1" />
                                ) : (
                                  <ChevronDown className="h-3 w-3 ml-1" />
                                )}
                              </Button>
                              <Link href={a.reportUrl || "/dashboard"}>
                                <Button size="sm" variant="outline" className="h-7 text-xs">
                                  Full Report
                                  <ExternalLink className="h-3 w-3 ml-1" />
                                </Button>
                              </Link>
                            </div>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr>
                            <td colSpan={showStudentColumn ? 8 : 7} className="bg-[#F8FAFC] dark:bg-[#121215] p-4">
                              {ansList.length === 0 ? (
                                <p className="text-xs text-[#64748B]">
                                  No question-level breakdown recorded for this attempt.
                                </p>
                              ) : (
                                <div className="space-y-2.5">
                                  {ansList.map((ans, idx) => (
                                    <div
                                      key={ans.questionId || idx}
                                      className={`rounded-xl border p-3 text-xs space-y-1.5 ${
                                        ans.isCorrect
                                          ? "border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/20"
                                          : ans.selectedIndex === null
                                          ? "border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#18181B]"
                                          : "border-red-300 dark:border-red-800 bg-red-50/70 dark:bg-red-950/20"
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
                                          Q{idx + 1}. {ans.questionTextEn}
                                        </span>
                                        {ans.isCorrect ? (
                                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                                            <CheckCircle2 className="h-3 w-3" />
                                            Correct (+{ans.marksAwarded})
                                          </span>
                                        ) : ans.selectedIndex === null ? (
                                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-zinc-800 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 shrink-0">
                                            <MinusCircle className="h-3 w-3" />
                                            Skipped (0)
                                          </span>
                                        ) : (
                                          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 dark:bg-red-900/50 px-2 py-0.5 text-[11px] font-bold text-red-700 dark:text-red-300 shrink-0">
                                            <XCircle className="h-3 w-3" />
                                            Wrong ({ans.marksAwarded})
                                          </span>
                                        )}
                                      </div>

                                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
                                        <span
                                          className={`inline-flex items-center gap-1 font-semibold ${
                                            ans.isCorrect
                                              ? "text-emerald-700 dark:text-emerald-300"
                                              : ans.selectedIndex === null
                                              ? "text-[#64748B]"
                                              : "text-red-700 dark:text-red-300"
                                          }`}
                                        >
                                          <ArrowRight className="h-3 w-3 shrink-0" />
                                          Your Answer:{" "}
                                          {ans.selectedOptionText || "Not Answered"}
                                        </span>
                                        {!ans.isCorrect && (
                                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-300">
                                            <ArrowRight className="h-3 w-3 shrink-0" />
                                            Correct Answer: {ans.correctOptionText}
                                          </span>
                                        )}
                                      </div>

                                      {ans.explanation && (
                                        <p className="text-[11px] text-[#475569] dark:text-[#A1A1AA]">
                                          <strong>Explanation:</strong> {ans.explanation}
                                        </p>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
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
                  {showStudentColumn && cert.recipientName && (
                    <p className="text-xs font-medium text-[#0F2A5C] dark:text-[#E4E4E7]">
                      Recipient: {cert.recipientName}
                    </p>
                  )}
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
