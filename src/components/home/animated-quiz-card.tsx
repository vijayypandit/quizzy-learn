"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Clock,
  Sparkles,
  CheckCircle2,
  XCircle,
  Flame,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
} from "lucide-react";
import { useLanguage } from "@/context/language-context";

const SAMPLE_QUESTIONS = [
  {
    subjectEn: "Atmospheric Science",
    subjectHi: "वायुमंडलीय विज्ञान",
    questionEn: "Which atmospheric layer contains the ozone shield that filters solar UV radiation?",
    questionHi: "वायुमंडल की कौन सी परत में ओजोन परत होती है जो सौर UV विकिरण को रोकती है?",
    options: [
      { label: "A", textEn: "Troposphere", textHi: "क्षोभमंडल" },
      { label: "B", textEn: "Stratosphere", textHi: "समतापमंडल", isCorrect: true },
      { label: "C", textEn: "Mesosphere", textHi: "मध्यमंडल" },
      { label: "D", textEn: "Thermosphere", textHi: "तापमंडल" },
    ],
    explanationEn: "The Stratosphere houses the Ozone Layer (O₃), blocking 97–99% of UV-B rays.",
    explanationHi: "समतापमंडल में ओजोन परत (O₃) होती है जो UV-B किरणों को रोकती है।",
  },
  {
    subjectEn: "Astronomy",
    subjectHi: "खगोल विज्ञान",
    questionEn: "What is the supermassive black hole at the center of our Milky Way galaxy?",
    questionHi: "हमारी आकाशगंगा के केंद्र में स्थित विशाल ब्लैक होल का नाम क्या है?",
    options: [
      { label: "A", textEn: "M87*", textHi: "M87*" },
      { label: "B", textEn: "Cygnus X-1", textHi: "सिग्नस X-1" },
      { label: "C", textEn: "Sagittarius A*", textHi: "सैजिटेरियस A*", isCorrect: true },
      { label: "D", textEn: "TON 618", textHi: "TON 618" },
    ],
    explanationEn: "Sagittarius A* (~4 million solar masses) sits 26,000 light-years away at the galactic core.",
    explanationHi: "सैजिटेरियस A* आकाशगंगा के केंद्र में स्थित ~40 लाख सौर द्रव्यमान का ब्लैक होल है।",
  },
  {
    subjectEn: "Computer Science",
    subjectHi: "कंप्यूटर विज्ञान",
    questionEn: "What is the average time complexity of Binary Search on a sorted array?",
    questionHi: "क्रमबद्ध सारणी (sorted array) में बाइनरी सर्च की औसत समय जटिलता क्या है?",
    options: [
      { label: "A", textEn: "O(log n)", textHi: "O(log n)", isCorrect: true },
      { label: "B", textEn: "O(n)", textHi: "O(n)" },
      { label: "C", textEn: "O(1)", textHi: "O(1)" },
      { label: "D", textEn: "O(n log n)", textHi: "O(n log n)" },
    ],
    explanationEn: "Binary Search halves the search space on each step, achieving logarithmic O(log n) speed.",
    explanationHi: "बाइनरी सर्च हर चरण में खोज क्षेत्र को आधा कर देता है, जिससे O(log n) गति मिलती है।",
  },
];

export function AnimatedQuizCard() {
  const { t } = useLanguage();
  const questions = SAMPLE_QUESTIONS;
  const [qIndex, setQIndex] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [seconds, setSeconds] = useState<number>(298);
  const [streakCount, setStreakCount] = useState<number>(0);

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

  const current = questions[qIndex] || questions[0];
  const progressPct = Math.round(((qIndex + 1) / questions.length) * 100);
  const selectedIsCorrect =
    selectedOption !== null && Boolean(current.options[selectedOption]?.isCorrect);

  const handleSelect = (idx: number) => {
    setSelectedOption(idx);
    if (current.options[idx]?.isCorrect) {
      setStreakCount((s) => s + 1);
    } else {
      setStreakCount(0);
    }
  };

  const handleNextQuestion = () => {
    setQIndex((prev) => (prev + 1) % questions.length);
    setSelectedOption(null);
  };

  return (
    <div className="relative w-full max-w-[460px] mx-auto rounded-2xl overflow-hidden border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#121214] shadow-sm">
      {/* Top subtle accent bar */}
      <div className="h-1 w-full bg-[#2563EB]" />

      <div className="p-4 sm:p-5 space-y-3.5">
        {/* Compact Top Meta Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E2E8F0] dark:border-[#27272A]">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] dark:bg-[#18181B] border border-[#DBEAFE] dark:border-blue-900/40 px-2.5 py-0.5 text-[11px] font-bold text-[#2563EB] dark:text-blue-400">
              <Sparkles className="h-3 w-3 text-[#2563EB]" />
              <span>{t("Live Simulation", "लाइव सिमुलेशन")}</span>
            </span>

            {streakCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                <Flame className="h-3 w-3 text-emerald-600" />
                <span>{streakCount}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-[11px] font-mono font-bold tabular-nums">
            <div className="flex items-center gap-1 rounded-lg bg-[#F8FAFC] dark:bg-[#18181B] px-2 py-0.5 text-[#0F2A5C] dark:text-[#FAFAFA] border border-[#E2E8F0] dark:border-[#27272A]">
              <Clock className="h-3 w-3 text-[#2563EB]" />
              <span>{formatTimer(seconds)}</span>
            </div>
          </div>
        </div>

        {/* Question Header & Progress */}
        <div>
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#64748B] dark:text-[#A1A1AA] mb-1">
            <span>
              {t(`Question 0${qIndex + 1} of 0${questions.length}`, `प्रश्न 0${qIndex + 1} / 0${questions.length}`)}
            </span>
            <span className="text-[#2563EB] dark:text-blue-400 font-bold">{progressPct}%</span>
          </div>
          <div className="w-full bg-[#E2E8F0] dark:bg-[#27272A] h-1.5 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#2563EB] to-[#F97316] transition-all duration-500 rounded-full"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Question Title */}
        <div className="space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#F97316]">
            {t(current.subjectEn, current.subjectHi)}
          </span>
          <h3 className="text-sm font-bold text-[#0F2A5C] dark:text-[#FAFAFA] leading-snug">
            {t(current.questionEn, current.questionHi)}
          </h3>
        </div>

        {/* Interactive Options Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {current.options.map((opt, idx) => {
            const isSelected = selectedOption === idx;
            const isCorrect = Boolean(opt.isCorrect);

            let cardStyle =
              "border-[#E2E8F0] dark:border-[#27272A] bg-[#F8FAFC] dark:bg-[#18181B] text-[#475569] dark:text-[#E4E4E7] hover:border-[#2563EB] dark:hover:border-blue-500/50";

            if (isSelected) {
              cardStyle = isCorrect
                ? "border-[#166534] ring-1 ring-[#166534] dark:border-emerald-600 bg-[#DCFCE7]/60 dark:bg-emerald-950/40 text-[#14532D] dark:text-emerald-300"
                : "border-red-500 ring-1 ring-red-500 dark:border-red-400 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300";
            }

            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => handleSelect(idx)}
                className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-colors ${cardStyle}`}
              >
                <div
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold transition-all ${
                    isSelected && isCorrect
                      ? "bg-[#166534] dark:bg-emerald-600 text-white"
                      : isSelected
                      ? "bg-red-500 text-white"
                      : "bg-white dark:bg-[#121214] border border-[#CBD5E1] dark:border-[#3F3F46] text-[#0F2A5C] dark:text-[#FAFAFA]"
                  }`}
                >
                  {isSelected && isCorrect ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : isSelected ? (
                    <XCircle className="h-3.5 w-3.5" />
                  ) : (
                    opt.label
                  )}
                </div>
                <span className="flex-1 text-xs font-semibold">{t(opt.textEn, opt.textHi)}</span>
              </button>
            );
          })}
        </div>

        {/* Instant Feedback Banner */}
        {selectedOption !== null && (
          <div
            className={`rounded-xl border p-2.5 text-[11px] flex items-start justify-between gap-2 ${
              selectedIsCorrect
                ? "border-[#86EFAC] dark:border-emerald-800 bg-[#DCFCE7]/70 dark:bg-emerald-950/30 text-[#14532D] dark:text-emerald-300"
                : "border-red-200 dark:border-red-900 bg-red-50/80 dark:bg-red-950/30 text-red-700 dark:text-red-300"
            }`}
          >
            <div className="flex items-start gap-2">
              {selectedIsCorrect ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#166534] dark:text-emerald-400 mt-0.5" />
              ) : (
                <XCircle className="h-3.5 w-3.5 shrink-0 text-red-500 mt-0.5" />
              )}
              <div>
                <strong className="font-bold">
                  {selectedIsCorrect
                    ? t("Correct!", "सही उत्तर!")
                    : t("Not quite — try another option!", "सही नहीं — दूसरा विकल्प चुनें!")}
                </strong>
                {selectedIsCorrect && (
                  <p className="mt-0.5 opacity-95 leading-snug">
                    {t(current.explanationEn, current.explanationHi)}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={handleNextQuestion}
              className="inline-flex items-center gap-0.5 shrink-0 rounded-lg bg-white/80 dark:bg-[#18181B] px-2 py-1 text-[10px] font-bold text-[#0F2A5C] dark:text-[#FAFAFA] border border-black/10 hover:bg-white"
            >
              <span>{t("Next", "अगला")}</span>
              <ChevronRight className="h-3 w-3" />
            </button>
          </div>
        )}

        {/* Footer Meta Row */}
        <div className="pt-1 flex items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1.5 text-[#475569] dark:text-[#A1A1AA]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#2563EB] dark:text-blue-400" />
            <span>{t("Instant Scoring · Live Analytics", "त्वरित अंकन · लाइव विश्लेषण")}</span>
          </div>

          <Link
            href="/marketplace"
            className="inline-flex items-center gap-1 font-bold text-[#F97316] hover:text-[#EA580C] dark:text-[#FB923C] hover:underline"
          >
            <span>{t("Explore Quizzes", "क्विज़ देखें")}</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
