"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Clock,
  Sparkles,
  CheckCircle2,
  Flame,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { useLanguage } from "@/context/language-context";

export function AnimatedQuizCard() {
  const { t } = useLanguage();
  const [selectedOption, setSelectedOption] = useState<number>(1); // default Stratosphere
  const [seconds, setSeconds] = useState<number>(298); // 04:58
  const [streakCount, setStreakCount] = useState<number>(5);
  const [xpPoints, setXpPoints] = useState<number>(350);

  // Subtle real-time timer animation
  useEffect(() => {
    const interval = setInterval(() => {
      setSeconds((prev) => (prev > 10 ? prev - 1 : 300));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const options = [
    { id: 0, label: "A", textEn: "Troposphere", textHi: "क्षोभमंडल" },
    {
      id: 1,
      label: "B",
      textEn: "Stratosphere",
      textHi: "समतापमंडल",
      isCorrect: true,
      explanationEn: "Contains the critical Ozone Layer (O₃) that shields biological life from solar ultraviolet radiation.",
      explanationHi: "इसमें महत्वपूर्ण ओजोन परत (O₃) होती है जो सौर पराबैंगनी विकिरण से जीवन की रक्षा करती है।",
    },
    { id: 2, label: "C", textEn: "Mesosphere", textHi: "मध्यमंडल" },
    { id: 3, label: "D", textEn: "Thermosphere", textHi: "तापमंडल" },
  ];

  const handleSelect = (idx: number) => {
    setSelectedOption(idx);
    if (idx === 1) {
      setXpPoints((p) => p + 50);
      setStreakCount((s) => s + 1);
    }
  };

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-[#DBEAFE] dark:border-[#27272A] bg-white dark:bg-[#121214] shadow-[0_1rem_3rem_rgba(37,99,235,0.08)] dark:shadow-[0_1rem_3rem_rgba(0,0,0,0.7)] transition-all">
      {/* Top dual-brand decorative gradient ribbon */}
      <div className="h-1.5 w-full bg-gradient-to-r from-[#2563EB] via-[#3B82F6] to-[#F97316]" />

      <div className="p-5 sm:p-6 space-y-5">
        {/* Top Meta Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0] dark:border-[#27272A]">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] dark:bg-[#18181B] border border-[#DBEAFE] dark:border-blue-900/40 px-3 py-1 text-xs font-bold text-[#2563EB] dark:text-blue-400">
              <Sparkles className="h-3.5 w-3.5 text-[#F97316] animate-spin" style={{ animationDuration: "6s" }} />
              <span>{t("Live Assessment Simulation", "लाइव परीक्षा सिमुलेशन")}</span>
            </span>

            <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800/60 px-2.5 py-1 text-xs font-bold text-[#EA580C] dark:text-orange-400">
              <Flame className="h-3.5 w-3.5 fill-[#F97316] text-[#F97316] animate-pulse" />
              <span>{streakCount} {t("Streak", "लगातार सही")}</span>
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs font-mono font-bold">
            <div className="flex items-center gap-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#18181B] px-2.5 py-1 text-[#0F2A5C] dark:text-[#FAFAFA] border border-[#E2E8F0] dark:border-[#27272A]">
              <Clock className="h-3.5 w-3.5 text-[#F97316] animate-pulse" />
              <span>{formatTimer(seconds)}</span>
            </div>
            <span className="text-[#2563EB] dark:text-blue-400 bg-[#EFF6FF] dark:bg-[#18181B] border border-[#DBEAFE] dark:border-[#27272A] px-2.5 py-1 rounded-lg">
              +{xpPoints} XP
            </span>
          </div>
        </div>

        {/* Question Header & Progress */}
        <div>
          <div className="flex items-center justify-between text-xs font-semibold text-[#64748B] dark:text-[#A1A1AA] mb-1.5">
            <span>{t("Question 04 of 10", "प्रश्न 04 / 10")}</span>
            <span className="text-[#2563EB] dark:text-blue-400 font-bold">40% {t("Completed", "पूर्ण")}</span>
          </div>
          <div className="w-full bg-[#E2E8F0] dark:bg-[#27272A] h-2 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#2563EB] to-[#F97316] transition-all duration-500 rounded-full"
              style={{ width: "40%" }}
            />
          </div>
        </div>

        {/* Question Title */}
        <div className="space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#F97316]">
            {t("Atmospheric Sciences & Geography", "वायुमंडलीय विज्ञान एवं भूगोल")}
          </span>
          <h3 className="text-sm sm:text-base font-bold text-[#0F2A5C] dark:text-[#FAFAFA] leading-snug">
            {t(
              "Which atmospheric layer contains the ozone shield that filters solar ultraviolet radiation?",
              "वायुमंडल की कौन सी परत में ओजोन परत होती है जो हानिकारक सौर पराबैंगनी विकिरण को रोकती है?"
            )}
          </h3>
        </div>

        {/* Interactive Options Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {options.map((opt) => {
            const isSelected = selectedOption === opt.id;
            const isCorrect = opt.isCorrect;

            let cardStyle =
              "border-[#E2E8F0] dark:border-[#27272A] bg-[#F8FAFC] dark:bg-[#18181B] text-[#475569] dark:text-[#E4E4E7] hover:border-[#2563EB] dark:hover:border-blue-500/50";

            if (isSelected) {
              if (isCorrect) {
                cardStyle =
                  "border-2 border-[#166534] dark:border-emerald-600 bg-[#DCFCE7]/60 dark:bg-emerald-950/40 text-[#14532D] dark:text-emerald-300 shadow-xs";
              } else {
                cardStyle =
                  "border-2 border-red-500 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300";
              }
            }

            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelect(opt.id)}
                className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${cardStyle}`}
              >
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition-all ${
                    isSelected && isCorrect
                      ? "bg-[#166534] dark:bg-emerald-600 text-white"
                      : isSelected
                      ? "bg-red-500 text-white"
                      : "bg-white dark:bg-[#121214] border border-[#CBD5E1] dark:border-[#3F3F46] text-[#0F2A5C] dark:text-[#FAFAFA]"
                  }`}
                >
                  {isSelected && isCorrect ? <CheckCircle2 className="h-4 w-4" /> : opt.label}
                </div>
                <div className="flex-1 text-xs font-semibold">
                  <span>{t(opt.textEn, opt.textHi)}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Option Feedback Banner */}
        {selectedOption === 1 && (
          <div className="rounded-xl border border-[#86EFAC] dark:border-emerald-800 bg-[#DCFCE7]/70 dark:bg-emerald-950/30 p-3 text-xs text-[#14532D] dark:text-emerald-300 flex items-start gap-2.5 animate-in fade-in slide-in-from-top-1">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#166534] dark:text-emerald-400 mt-0.5" />
            <div>
              <strong className="block font-bold">
                {t("Outstanding! Correct Answer (+50 XP)", "शानदार! सही उत्तर (+50 XP)")}
              </strong>
              <p className="mt-0.5 text-[11px] leading-relaxed opacity-95">
                {t(options[1].explanationEn || "", options[1].explanationHi || "")}
              </p>
            </div>
          </div>
        )}

        {/* Footer Meta Row */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-[#475569] dark:text-[#A1A1AA]">
            <ShieldCheck className="h-4 w-4 text-[#2563EB] dark:text-blue-400" />
            <span>{t("Instant Scoring · Verified Credential Track", "त्वरित अंकन · सत्यापित क्रेडेंशियल ट्रैक")}</span>
          </div>

          <Link
            href="/marketplace"
            className="inline-flex items-center gap-1.5 font-bold text-[#F97316] hover:text-[#EA580C] dark:text-[#FB923C] hover:underline"
          >
            <span>{t("Take Real Examination", "वास्तविक परीक्षा दें")}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
