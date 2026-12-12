"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Clock,
  BookOpen,
  Share2,
  ArrowRight,
  Check,
  Award,
  Target,
  Building2,
  CheckCircle2,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getQuizStatus } from "@/lib/utils/date";
import { useToast } from "@/context/toast-context";
import { useLanguage } from "@/context/language-context";
import { LiveCountdown } from "@/components/quiz/live-countdown";

export interface QuizCardData {
  id: string;
  titleEn: string;
  titleHi?: string | null;
  descriptionEn: string;
  descriptionHi?: string | null;
  subject: string;
  language: "EN" | "HI" | "BOTH";
  durationMinutes: number;
  totalQuestions?: number;
  passingPercent?: number;
  startAt?: string | Date | null;
  endAt?: string | Date | null;
  isChallenge: boolean;
  isPartner: boolean;
  orgId?: string | null;
  creatorName?: string | null;
  status?: string;
  organizationName?: string | null;
  organization?: {
    name: string;
    slug: string;
  } | null;
}

interface QuizCardProps {
  quiz: QuizCardData;
}

// Subject color accent mappings for professional visual hierarchy
function getSubjectTheme(subject: string) {
  const s = subject.toLowerCase();
  if (s.includes("technical") || s.includes("computer")) {
    return {
      border: "border-l-cyan-500",
      badgeBg: "bg-cyan-50 dark:bg-cyan-950/40",
      badgeText: "text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800",
      dot: "bg-cyan-500",
    };
  }
  if (s.includes("math")) {
    return {
      border: "border-l-violet-500",
      badgeBg: "bg-violet-50 dark:bg-violet-950/40",
      badgeText: "text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800",
      dot: "bg-violet-500",
    };
  }
  if (s.includes("nepal") || s.includes("loksewa") || s.includes("public service")) {
    return {
      border: "border-l-teal-500",
      badgeBg: "bg-teal-50 dark:bg-teal-950/40",
      badgeText: "text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800",
      dot: "bg-teal-500",
    };
  }
  if (s.includes("bio")) {
    return {
      border: "border-l-emerald-500",
      badgeBg: "bg-emerald-50 dark:bg-emerald-950/40",
      badgeText: "text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
      dot: "bg-emerald-500",
    };
  }
  if (s.includes("chem")) {
    return {
      border: "border-l-purple-500",
      badgeBg: "bg-purple-50 dark:bg-purple-950/40",
      badgeText: "text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800",
      dot: "bg-purple-500",
    };
  }
  if (s.includes("hist")) {
    return {
      border: "border-l-amber-500",
      badgeBg: "bg-amber-50 dark:bg-amber-950/40",
      badgeText: "text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800",
      dot: "bg-amber-500",
    };
  }
  if (s.includes("polit")) {
    return {
      border: "border-l-indigo-500",
      badgeBg: "bg-indigo-50 dark:bg-indigo-950/40",
      badgeText: "text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800",
      dot: "bg-indigo-500",
    };
  }
  if (s.includes("geog") || s.includes("map")) {
    return {
      border: "border-l-sky-500",
      badgeBg: "bg-sky-50 dark:bg-sky-950/40",
      badgeText: "text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800",
      dot: "bg-sky-500",
    };
  }
  if (s.includes("affairs") || s.includes("current")) {
    return {
      border: "border-l-rose-500",
      badgeBg: "bg-rose-50 dark:bg-rose-950/40",
      badgeText: "text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800",
      dot: "bg-rose-500",
    };
  }
  return {
    border: "border-l-[#2563EB]",
    badgeBg: "bg-blue-50 dark:bg-blue-950/40",
    badgeText: "text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800",
    dot: "bg-blue-600",
  };
}

export function QuizCard({ quiz }: QuizCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const { language: currentLang, t } = useLanguage();

  const title = currentLang === "hi" && quiz.titleHi ? quiz.titleHi : quiz.titleEn;
  const description =
    currentLang === "hi" && quiz.descriptionHi ? quiz.descriptionHi : quiz.descriptionEn;

  const status = getQuizStatus(quiz.startAt, quiz.endAt);
  const theme = getSubjectTheme(quiz.subject);

  const langLabel =
    quiz.language === "BOTH"
      ? "Bilingual (EN/NE)"
      : quiz.language === "HI"
      ? "Nepali (नेपाली)"
      : "English";

  const handleShare = async (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const url = `${window.location.origin}/quiz/${quiz.id}`;
    let success = false;

    try {
      if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        success = true;
      }
    } catch {
      success = false;
    }

    if (!success && typeof document !== "undefined") {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = url;
        textarea.style.position = "fixed";
        textarea.style.left = "-9999px";
        textarea.style.top = "-9999px";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        success = document.execCommand("copy");
        document.body.removeChild(textarea);
      } catch {
        success = false;
      }
    }

    if (success) {
      setCopied(true);
      toast(t("Link copied to clipboard!", "लिंक क्लिपबोर्ड पर कॉपी हो गया!"));
      setTimeout(() => setCopied(false), 2200);
    } else {
      if (typeof window !== "undefined") {
        window.prompt(t("Copy quiz link:", "क्विज़ लिंक कॉपी करें:"), url);
      }
      toast(t("Link copied to clipboard!", "लिंक क्लिपबोर्ड पर कॉपी हो गया!"));
    }
  };

  return (
    <Card className={`relative overflow-hidden flex flex-col justify-between border-l-4 ${theme.border} border-t border-r border-b border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#121215] shadow-sm hover:shadow-md hover:-translate-y-1 hover:border-[#CBD5E1] dark:hover:border-[#3F3F46] transition-all duration-300 ease-out rounded-2xl group`}>
      {/* Challenge Gold Diagonal Ribbon */}
      {quiz.isChallenge && (
        <div className="absolute top-0 right-0 w-28 h-28 overflow-hidden pointer-events-none z-10">
          <div className="bg-gradient-to-r from-amber-400 to-yellow-500 text-amber-950 font-extrabold text-[10px] py-1 text-center shadow-md transform rotate-45 translate-x-8 translate-y-3 w-32 uppercase tracking-widest border-b border-yellow-300">
            ★ Challenge
          </div>
        </div>
      )}

      <div className="p-4 pb-2.5">
        {/* Top Badges Row: Subject, Language, Status, Partner */}
        <div className="flex flex-wrap items-center gap-1.5 mb-2 pr-6">
          {/* Subject Pill with colored accent dot */}
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${theme.badgeBg} ${theme.badgeText}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${theme.dot}`} />
            {quiz.subject}
          </span>

          {/* Language Pill */}
          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#F1F5F9] dark:bg-[#1C1C21] text-[#475569] dark:text-[#A1A1AA] border border-[#E2E8F0] dark:border-[#27272A]">
            {langLabel}
          </span>

          {/* Status Badge */}
          {status === "open" && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {t("Open now", "अभी खुला है")}
            </span>
          )}
          {status === "upcoming" && (
            <LiveCountdown startAt={quiz.startAt} endAt={quiz.endAt} />
          )}
          {status === "ended" && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
              {t("Ended", "समाप्त")}
            </span>
          )}

          {(quiz.isPartner || Boolean(quiz.orgId) || Boolean(quiz.organizationName)) && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              <Building2 className="h-3 w-3" />
              {quiz.organizationName || quiz.organization?.name || "Partner Institute"}
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className="text-sm sm:text-base font-bold text-[#0F2A5C] dark:text-[#FAFAFA] leading-snug mb-1.5 group-hover:text-[#2563EB] dark:group-hover:text-blue-400 transition-colors">
          {title}
        </h3>

        {/* Description: 2 lines with expand toggle */}
        <div className="text-xs text-[#475569] dark:text-[#A1A1AA] mb-3 leading-relaxed">
          <p className={expanded ? "" : "line-clamp-2"}>{description}</p>
          {description && description.length > 80 && (
            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              className="text-[#2563EB] dark:text-blue-400 hover:underline font-semibold text-xs mt-1 block"
            >
              {expanded ? t("View less", "कम देखें") : t("View more", "और देखें")}
            </button>
          )}
        </div>

        {/* Professional Exam Specification Box (Metrics Dashboard) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2 rounded-xl bg-[#F8FAFC] dark:bg-[#18181C] border border-[#E2E8F0] dark:border-[#27272A] text-xs">
          {/* Duration */}
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-bold tracking-wider text-[#64748B] dark:text-[#71717A] flex items-center gap-1">
              <Clock className="h-3 w-3 text-[#2563EB]" />
              {t("Time", "समय")}
            </span>
            <span className="font-semibold text-[#0F2A5C] dark:text-[#FAFAFA] mt-0.5">
              {quiz.durationMinutes} {t("mins", "मिनट")}
            </span>
          </div>

          {/* Total Questions */}
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-bold tracking-wider text-[#64748B] dark:text-[#71717A] flex items-center gap-1">
              <BookOpen className="h-3 w-3 text-[#2563EB]" />
              {t("Questions", "प्रश्न")}
            </span>
            <span className="font-semibold text-[#0F2A5C] dark:text-[#FAFAFA] mt-0.5">
              {quiz.totalQuestions || 20} {t("MCQs", "प्रश्न")}
            </span>
          </div>

          {/* Pass Benchmark */}
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-bold tracking-wider text-[#64748B] dark:text-[#71717A] flex items-center gap-1">
              <Target className="h-3 w-3 text-emerald-600" />
              {t("Cutoff", "कटऑफ")}
            </span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
              {quiz.passingPercent || 60}%
            </span>
          </div>

          {/* Certificate Ready */}
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-bold tracking-wider text-[#64748B] dark:text-[#71717A] flex items-center gap-1">
              <Award className="h-3 w-3 text-amber-500" />
              {t("Award", "प्रमाणपत्र")}
            </span>
            <span className="font-semibold text-[#0F2A5C] dark:text-[#FAFAFA] mt-0.5 truncate">
              {t("Verified PDF", "सत्यापित PDF")}
            </span>
          </div>
        </div>

      </div>

      {/* Card Action Footer */}
      <div>
        <div className="border-t border-[#E2E8F0] dark:border-[#27272A]" />
        <div className="px-4 py-2.5 flex items-center justify-between gap-2 bg-[#FCFDFE] dark:bg-[#141417]">
          {/* Left: Quick Status or Accreditation */}
          <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#A1A1AA]">
            <CheckCircle2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            <span className="font-medium text-[11px]">
              {quiz.isPartner || Boolean(quiz.orgId) || Boolean(quiz.organizationName)
                ? t("Accredited Partner Test", "मान्यता प्राप्त पार्टनर टेस्ट")
                : t("Standard Curriculum", "मानक पाठ्यक्रम")}
            </span>
          </div>

          {/* Right: Share + Start Quiz Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl bg-white dark:bg-[#1C1C21] text-[#475569] dark:text-[#A1A1AA] hover:text-[#2563EB] dark:hover:text-blue-400 border border-[#E2E8F0] dark:border-[#27272A] hover:border-[#CBD5E1] dark:hover:border-[#3F3F46] text-xs font-semibold transition-all hover:scale-105 active:scale-95 shadow-2xs"
              title={t("Share test link with colleagues / students", "साथियों के साथ टेस्ट साझा करें")}
              aria-label="Share quiz link"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500 animate-in zoom-in-50" />
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                    {t("Copied!", "कॉपी!")}
                  </span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {t("Share", "शेयर")}
                  </span>
                </>
              )}
            </button>

            {status === "open" ? (
              <Link href={`/quiz/${quiz.id}`}>
                <Button variant="primary" size="sm" className="h-9 px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm hover:shadow-md transition-all hover:scale-105 active:scale-95 bg-[#2563EB] hover:bg-[#1D4ED8]">
                  <span>{t("Take Quiz", "क्विज़ शुरू करें")}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : status === "upcoming" ? (
              <Button variant="outline" size="sm" disabled className="h-9 px-3 rounded-xl text-xs font-medium text-[#94A3B8]">
                {t("Starts soon", "जल्द शुरू होगा")}
              </Button>
            ) : (
              <Button variant="outline" size="sm" disabled className="h-9 px-3 rounded-xl text-xs font-medium text-[#94A3B8]">
                {t("Closed", "समाप्त")}
              </Button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}

// Compact Syllabus / Table Row Component for professional tabular scanning
export function QuizRowItem({ quiz }: { quiz: QuizCardData }) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const { language: currentLang, t } = useLanguage();

  const title = currentLang === "hi" && quiz.titleHi ? quiz.titleHi : quiz.titleEn;
  const status = getQuizStatus(quiz.startAt, quiz.endAt);
  const theme = getSubjectTheme(quiz.subject);

  const handleShare = async (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const url = `${window.location.origin}/quiz/${quiz.id}`;
    let success = false;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        success = true;
      }
    } catch {
      success = false;
    }
    if (success) {
      setCopied(true);
      toast(t("Link copied to clipboard!", "लिंक क्लिपबोर्ड पर कॉपी हो गया!"));
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <div className={`p-4 rounded-xl border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#121215] flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all duration-300 hover:-translate-y-0.5 shadow-sm hover:shadow-md hover:border-[#CBD5E1] border-l-4 ${theme.border}`}>
      {/* Left: Info */}
      <div className="flex-1 space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${theme.badgeBg} ${theme.badgeText}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${theme.dot}`} />
            {quiz.subject}
          </span>
          <span className="text-[11px] font-medium text-[#64748B] dark:text-[#A1A1AA] bg-[#F1F5F9] dark:bg-[#1C1C21] px-2 py-0.5 rounded-md border border-[#E2E8F0] dark:border-[#27272A]">
            {quiz.language === "BOTH" ? "Bilingual" : quiz.language}
          </span>
          {quiz.isChallenge && (
            <span className="text-[10px] font-extrabold uppercase tracking-wide bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 px-2 py-0.5 rounded">
              ★ Challenge
            </span>
          )}
        </div>
        <h4 className="text-sm font-bold text-[#0F2A5C] dark:text-[#FAFAFA] truncate">
          {title}
        </h4>
        <p className="text-xs text-[#64748B] dark:text-[#A1A1AA] line-clamp-1">
          {quiz.descriptionEn}
        </p>
      </div>

      {/* Middle: Metrics */}
      <div className="flex items-center gap-4 text-xs font-medium text-[#475569] dark:text-[#A1A1AA] shrink-0 border-y md:border-y-0 md:border-x border-[#E2E8F0] dark:border-[#27272A] py-2 md:py-0 md:px-5">
        <div className="flex items-center gap-1" title="Duration">
          <Clock className="h-3.5 w-3.5 text-[#2563EB]" />
          <span>{quiz.durationMinutes}m</span>
        </div>
        <div className="flex items-center gap-1" title="Questions">
          <BookOpen className="h-3.5 w-3.5 text-[#2563EB]" />
          <span>{quiz.totalQuestions || 20} Qs</span>
        </div>
        <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400" title="Passing Cutoff">
          <Target className="h-3.5 w-3.5" />
          <span>{quiz.passingPercent || 60}% Cutoff</span>
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={handleShare}
          className="h-8 px-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#27272A] text-xs font-semibold text-[#475569] dark:text-[#A1A1AA] hover:text-[#2563EB] dark:hover:text-blue-400 transition-colors"
          title="Share test"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Share2 className="h-3.5 w-3.5" />}
        </button>

        {status === "open" ? (
          <Link href={`/quiz/${quiz.id}`}>
            <Button variant="primary" size="sm" className="h-8 px-3.5 text-xs font-bold flex items-center gap-1">
              <span>{t("Take Test", "टेस्ट दें")}</span>
              <ArrowRight className="h-3 w-3" />
            </Button>
          </Link>
        ) : (
          <Button variant="outline" size="sm" disabled className="h-8 px-3 text-xs text-[#94A3B8]">
            {status === "upcoming" ? t("Soon", "जल्द") : t("Ended", "समाप्त")}
          </Button>
        )}
      </div>
    </div>
  );
}
