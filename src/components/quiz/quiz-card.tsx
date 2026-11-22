"use client";

import { useState } from "react";
import Link from "next/link";
import { Clock, BookOpen, Share2, ArrowRight, Check } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/pill";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatQuizDate, getQuizStatus } from "@/lib/utils/date";
import { useToast } from "@/context/toast-context";
import { useLanguage } from "@/context/language-context";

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
  status?: string;
  organization?: {
    name: string;
    slug: string;
  } | null;
}

interface QuizCardProps {
  quiz: QuizCardData;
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

  const langLabel =
    quiz.language === "BOTH"
      ? "HI / EN"
      : quiz.language === "HI"
      ? "Hindi"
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
    <Card className="relative overflow-hidden flex flex-col justify-between border border-[#DBEAFE] dark:border-[#27272A] bg-white dark:bg-[#121214] transition-all hover:shadow-xl dark:hover:shadow-[0_12px_32px_rgba(0,0,0,0.8)] hover:scale-[1.02] rounded-2xl shadow-[0_.35rem_1.25rem_#1725540a]">
      {/* Challenge Gold Diagonal Ribbon */}
      {quiz.isChallenge && (
        <div className="absolute top-0 right-0 w-28 h-28 overflow-hidden pointer-events-none z-10">
          <div className="bg-[#FACC15] text-[#854D0E] font-bold text-[11px] py-1 text-center shadow-sm transform rotate-45 translate-x-7 translate-y-4 w-32 uppercase tracking-wider">
            Challenge
          </div>
        </div>
      )}

      <div className="p-6 pb-4">
        {/* Top Row: [Subject Pill] [Language Pill] [Open now Green Pill] */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <Pill variant="subject" className="font-medium text-xs">
            {quiz.subject}
          </Pill>
          <Pill variant="language" className="font-medium text-xs">
            {langLabel}
          </Pill>
          {status === "open" && (
            <Badge variant="open" className="text-xs font-medium">
              {t("Open now", "अभी खुला है")}
            </Badge>
          )}
          {status === "upcoming" && (
            <Badge variant="upcoming" className="text-xs font-medium">
              {t("Upcoming", "आगामी")}
            </Badge>
          )}
          {status === "ended" && (
            <Badge variant="closed" className="text-xs font-medium">
              {t("Ended", "समाप्त")}
            </Badge>
          )}
        </div>

        {/* Title bold 18px */}
        <h3 className="text-lg font-bold text-[#0F2A5C] leading-snug mb-2">
          {title}
        </h3>

        {/* Description: 2 lines + "View more" */}
        <div className="text-sm text-[#475569] mb-4">
          <p className={expanded ? "" : "line-clamp-2"}>{description}</p>
          {description && description.length > 80 && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="text-[#2563EB] hover:underline font-medium text-xs mt-1 block"
            >
              {expanded ? t("View less", "कम देखें") : t("View more", "और देखें")}
            </button>
          )}
        </div>

        {/* Scheduled start & end dates */}
        <div className="space-y-1 text-xs text-[#64748B] bg-[#F8FAFC] p-3 rounded-lg border border-[#E2E8F0]">
          <div>
            <span className="font-semibold text-[#475569]">
              {t("Scheduled start:", "शुरू होने का समय:")}{" "}
            </span>
            {formatQuizDate(quiz.startAt)}
          </div>
          <div>
            <span className="font-semibold text-[#475569]">
              {t("Scheduled end:", "समाप्त होने का समय:")}{" "}
            </span>
            {formatQuizDate(quiz.endAt)}
          </div>
        </div>
      </div>

      <div>
        {/* Divider */}
        <div className="border-t border-[#E2E8F0]" />

        {/* Bottom Row */}
        <div className="p-4 sm:p-6 pt-4 flex flex-wrap items-center justify-between gap-3">
          {/* Bottom Left: [Clock] Duration, [Book] Questions */}
          <div className="flex items-center gap-4 text-xs font-medium text-[#475569]">
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-[#2563EB]" />
              {quiz.durationMinutes} {t("minutes", "मिनट")}
            </span>
            <span className="flex items-center gap-1.5">
              <BookOpen className="h-4 w-4 text-[#2563EB]" />
              {quiz.totalQuestions || 20} {t("questions", "प्रश्न")}
            </span>
          </div>

          {/* Bottom Right: [Start quiz] [Share / invite] */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-[10px] bg-[#EFF6FF] dark:bg-[#18181B] text-[#2563EB] dark:text-blue-400 hover:bg-[#DBEAFE] dark:hover:bg-[#27272A] border border-transparent dark:border-[#27272A] text-xs font-medium transition-all hover:scale-105 active:scale-95"
              title={t("Share / invite", "शेयर / आमंत्रित करें")}
              aria-label="Share quiz link"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500 animate-in zoom-in-50" />
                  <span className="hidden sm:inline text-emerald-600 dark:text-emerald-400 font-semibold">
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
                <Button variant="primary" size="sm" className="h-9 px-3.5 text-xs flex items-center gap-1">
                  <span>{t("Start quiz", "शुरू करें")}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : status === "upcoming" ? (
              <Button variant="outline" size="sm" disabled className="h-9 px-3.5 text-xs text-[#94A3B8]">
                {t("Starts soon", "जल्द शुरू होगा")}
              </Button>
            ) : (
              <Button variant="outline" size="sm" disabled className="h-9 px-3.5 text-xs text-[#94A3B8]">
                {t("Ended", "समाप्त")}
              </Button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
