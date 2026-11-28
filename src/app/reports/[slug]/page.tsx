"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  MinusCircle,
  Clock,
  ArrowRight,
  RotateCcw,
  Award,
  AlertCircle,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useLanguage } from "@/context/language-context";
import { AttemptRecord } from "@/lib/data/db";

export default function SecureReportPage({
  params,
}: {
  params: { slug: string };
}) {
  const { t, language } = useLanguage();
  const router = useRouter();
  const [attempt, setAttempt] = useState<AttemptRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [claimingCert, setClaimingCert] = useState(false);

  const reportSlug = params.slug;

  useEffect(() => {
    async function fetchReport() {
      try {
        const res = await fetch(`/api/reports/${encodeURIComponent(reportSlug)}`);
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || "Report not found or access denied");
        }
        const data = await res.json();
        setAttempt(data.attempt);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to load attempt report";
        setError(msg);
      } finally {
        setLoading(false);
      }
    }

    fetchReport();
  }, [reportSlug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1120px] px-4 py-24 text-center">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-[#2563EB] border-r-transparent"></div>
        <p className="mt-3 text-sm text-[#475569]">
          {t("Loading your secure report...", "आपकी सुरक्षित रिपोर्ट लोड हो रही है...")}
        </p>
      </div>
    );
  }

  if (error || !attempt) {
    return (
      <div className="mx-auto max-w-[500px] px-4 py-24 text-center">
        <Card className="p-8">
          <AlertCircle className="h-10 w-10 text-red-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-[#0F2A5C] dark:text-[#FAFAFA] mb-2">
            {t("Report Unavailable", "रिपोर्ट उपलब्ध नहीं है")}
          </h2>
          <p className="text-xs text-[#64748B] mb-6">
            {error || t("Could not load the requested attempt report.", "अनुरोधित प्रयास रिपोर्ट लोड नहीं की जा सकी।")}
          </p>
          <Link href="/dashboard">
            <Button variant="primary">{t("Back to Progress", "प्रगति पर वापस")}</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const minutesTaken = Math.floor(attempt.timeSpentSeconds / 60);
  const secondsTaken = attempt.timeSpentSeconds % 60;
  const timeFormatted = `${minutesTaken}m ${secondsTaken}s`;

  return (
    <div className="mx-auto max-w-[1120px] px-4 sm:px-6 py-10 space-y-8">
      {/* 1. SCORE SUMMARY HERO CARD */}
      <div className="p-8 sm:p-10 bg-white dark:bg-[#121215] border border-[#E2E8F0] dark:border-[#27272A] rounded-2xl shadow-sm text-center">
        <div className="max-w-2xl mx-auto space-y-6">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            {t("Performance Report", "प्रदर्शन रिपोर्ट")}
          </span>

          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
            {language === "hi" && attempt.quizTitleHi
              ? attempt.quizTitleHi
              : attempt.quizTitleEn}
          </h1>

          {/* Big Score Circle */}
          <div className="flex flex-col items-center justify-center py-2">
            <div className="relative flex h-36 w-36 sm:h-40 sm:w-40 items-center justify-center rounded-full border-8 border-[#EFF6FF] bg-white shadow-inner">
              <div
                className={`absolute inset-0 rounded-full border-8 transition-all ${
                  attempt.passed ? "border-[#2563EB]" : "border-red-500"
                }`}
                style={{
                  clipPath: `polygon(50% 50%, 50% 0%, ${
                    attempt.percentage >= 25 ? "100% 0%," : ""
                  } ${attempt.percentage >= 50 ? "100% 100%," : ""} ${
                    attempt.percentage >= 75 ? "0% 100%," : ""
                  } ${attempt.percentage >= 100 ? "0% 0%," : ""} 50% 50%)`,
                }}
              />
              <div className="relative z-10 text-center">
                <span className="text-3xl sm:text-4xl font-extrabold text-[#0F2A5C] block">
                  {attempt.score}/{attempt.total}
                </span>
                <span className="text-xs font-bold text-[#2563EB] tracking-wide">
                  {attempt.percentage}%
                </span>
              </div>
            </div>
          </div>

          {/* Pass / Fail Badge */}
          <div className="flex flex-col items-center justify-center gap-2">
            {attempt.passed ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-4 py-1.5 text-sm font-bold text-[#166534]">
                <CheckCircle2 className="h-4 w-4" />
                <span>{t("PASSED", "उत्तीर्ण")}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-4 py-1.5 text-sm font-bold text-red-700">
                <XCircle className="h-4 w-4" />
                <span>{t("FAILED", "अनुत्तीर्ण")}</span>
              </span>
            )}

            <p className="text-xs text-[#64748B]">
              {attempt.passed
                ? t(
                    `Congratulations! You achieved ${attempt.percentage}% (Benchmark: ${attempt.passingPercent}%).`,
                    `बधाई! आपने ${attempt.percentage}% अंक प्राप्त किए (मानदंड: ${attempt.passingPercent}%)।`
                  )
                : t(
                    `Benchmark to pass: ${attempt.passingPercent}%. Review the questions below and retake anytime.`,
                    `उत्तीर्ण होने के लिए न्यूनतम: ${attempt.passingPercent}%। नीचे प्रश्नों की समीक्षा करें।`
                  )}
            </p>
          </div>

          {attempt.passed && (
            <div className="mt-4 rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] p-4 text-xs font-medium text-[#2563EB] flex flex-col sm:flex-row items-center justify-between gap-3 text-left">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2563EB] text-white shrink-0">
                  <Award className="h-5 w-5" />
                </div>
                <div>
                  <strong className="text-[#0F2A5C] text-sm block">
                    {t("Official Certificate Unlocked!", "आधिकारिक प्रमाणपत्र अनलॉक!")}
                  </strong>
                  <span className="text-[#475569]">
                    {t(
                      "You passed this examination and qualified for an official verified credential.",
                      "आपने यह परीक्षा उत्तीर्ण की और आधिकारिक सत्यापित क्रेडेंशियल के योग्य हैं।"
                    )}
                  </span>
                </div>
              </div>

              <Button
                variant="primary"
                size="sm"
                disabled={claimingCert}
                onClick={async () => {
                  setClaimingCert(true);
                  try {
                    const meRes = await fetch("/api/auth/me")
                      .then((r) => (r.ok ? r.json() : { user: null }))
                      .catch(() => ({ user: null }));
                    const res = await fetch("/api/certificates", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        attemptId: attempt.id,
                        recipientName: meRes.user?.name || "Student",
                      }),
                    });
                    if (res.ok) {
                      const data = await res.json();
                      router.push(`/certificate/${data.certificate.certificateCode}`);
                    } else {
                      router.push(`/dashboard?tab=certificates`);
                    }
                  } catch {
                    router.push(`/dashboard?tab=certificates`);
                  } finally {
                    setClaimingCert(false);
                  }
                }}
                className="bg-[#166534] hover:bg-[#14532D] text-xs font-bold whitespace-nowrap px-4 py-2"
              >
                <Award className="h-4 w-4 mr-1.5" />
                <span>
                  {claimingCert
                    ? t("Issuing...", "जारी किया जा रहा है...")
                    : t("View Certificate", "प्रमाणपत्र देखें")}
                </span>
                <ArrowRight className="h-4 w-4 ml-1.5" />
              </Button>
            </div>
          )}

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
            <Link href={`/quiz/${attempt.quizId}`}>
              <Button variant="secondary" className="flex items-center gap-1.5">
                <RotateCcw className="h-4 w-4" />
                <span>{t("Retake Quiz", "पुनः प्रयास करें")}</span>
              </Button>
            </Link>
            <Link href="/marketplace">
              <Button variant="primary" className="flex items-center gap-1.5">
                <span>{t("Explore Marketplace", "मार्केटप्लेस देखें")}</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* 2. STATS BREAKDOWN CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#121215] rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#64748B]">{t("Correct", "सही")}</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#166534]">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-[#166534]">{attempt.correctCount}</p>
          <span className="text-[11px] text-[#64748B]">
            {attempt.total > 0 ? Math.round((attempt.correctCount / attempt.total) * 100) : 0}%{" "}
            {t("accuracy", "सटीकता")}
          </span>
        </div>

        <div className="p-5 border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#121215] rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#64748B]">{t("Incorrect", "गलत")}</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-100 text-red-600">
              <XCircle className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-red-600">{attempt.wrongCount}</p>
          <span className="text-[11px] text-[#64748B]">{t("Needs improvement", "सुधार की आवश्यकता")}</span>
        </div>

        <div className="p-5 border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#121215] rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#64748B]">{t("Skipped", "छोड़े गए")}</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F1F5F9] text-[#64748B]">
              <MinusCircle className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-[#64748B]">{attempt.skippedCount}</p>
          <span className="text-[11px] text-[#64748B]">{t("Unanswered questions", "अनुत्तरित प्रश्न")}</span>
        </div>

        <div className="p-5 border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#121215] rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#64748B]">{t("Time Taken", "लिया गया समय")}</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">{timeFormatted}</p>
          <span className="text-[11px] text-[#64748B]">{t("Total examination duration", "कुल परीक्षा अवधि")}</span>
        </div>
      </div>

      {/* 3. QUESTION-BY-QUESTION DETAILED REVIEW */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
            {t("Question Review & Explanation", "प्रश्न समीक्षा और स्पष्टीकरण")}
          </h2>
          <span className="text-xs font-semibold text-[#64748B]">
            {attempt.answers.length} {t("questions", "प्रश्न")}
          </span>
        </div>

        <div className="space-y-4">
          {attempt.answers.map((ans, idx) => (
            <div
              key={ans.questionId || idx}
              className="p-6 bg-white dark:bg-[#121215] border border-[#E2E8F0] dark:border-[#27272A] rounded-2xl shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0] dark:border-[#27272A]">
                <span className="text-xs font-bold text-[#2563EB]">
                  {t("Question", "प्रश्न")} {idx + 1}
                </span>

                {ans.isCorrect ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#166534] bg-[#DCFCE7] px-2.5 py-0.5 rounded-full">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{t("Correct", "सही")} (+{ans.marksAwarded})</span>
                  </span>
                ) : ans.selectedIndex === null ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#64748B] bg-[#F1F5F9] px-2.5 py-0.5 rounded-full">
                    <MinusCircle className="h-3.5 w-3.5" />
                    <span>{t("Skipped", "छोड़ा गया")} (0)</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700 bg-red-100 px-2.5 py-0.5 rounded-full">
                    <XCircle className="h-3.5 w-3.5" />
                    <span>{t("Incorrect", "गलत")} ({ans.marksAwarded})</span>
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <h3 className="text-sm sm:text-base font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
                  {ans.questionTextEn}
                </h3>
                {ans.questionTextHi && (
                  <p className="text-xs text-[#64748B]">{ans.questionTextHi}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div
                  className={`p-3 rounded-xl border ${
                    ans.isCorrect
                      ? "border-[#86EFAC] bg-[#DCFCE7] text-[#166534]"
                      : ans.selectedIndex === null
                      ? "border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]"
                      : "border-red-200 bg-red-50 text-red-700"
                  }`}
                >
                  <span className="font-semibold inline-flex items-center gap-1 mb-1">
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                    {t("Your Answer:", "आपका उत्तर:")}
                  </span>
                  <span className="block">{ans.selectedOptionText || "Not Answered"}</span>
                </div>

                <div className="p-3 rounded-xl border border-[#86EFAC] bg-[#DCFCE7] text-[#166534]">
                  <span className="font-semibold inline-flex items-center gap-1 mb-1">
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                    {t("Correct Answer:", "सही उत्तर:")}
                  </span>
                  <span className="block">{ans.correctOptionText}</span>
                </div>
              </div>

              {ans.explanation && (
                <div className="rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] p-3 text-xs text-[#2563EB] flex items-start gap-2">
                  <BookOpen className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block mb-0.5">{t("Explanation:", "स्पष्टीकरण:")}</strong>
                    <p className="text-[#1E40AF] leading-relaxed">{ans.explanation}</p>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
