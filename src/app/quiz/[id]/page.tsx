"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Clock,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  RotateCcw,
  AlertTriangle,
  AlertCircle,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useLanguage } from "@/context/language-context";
import { useToast } from "@/context/toast-context";
import { getQuizStatus, formatQuizDate } from "@/lib/utils/date";

interface QuestionOption {
  textEn: string;
  textHi?: string;
}

interface QuizQuestion {
  id: string;
  textEn: string;
  textHi?: string;
  options: QuestionOption[];
  marks: number;
}

interface QuizDetails {
  id: string;
  titleEn: string;
  titleHi?: string;
  subject: string;
  language: "EN" | "HI" | "BOTH";
  durationMinutes: number;
  totalQuestions: number;
  passingPercent: number;
  startAt?: string | null;
  endAt?: string | null;
  isChallenge: boolean;
  questions: QuizQuestion[];
}

export default function TakeQuizPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { t, language } = useLanguage();
  const { toast } = useToast();

  const [quiz, setQuiz] = useState<QuizDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Active quiz state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number | null>>({});
  const [markedQuestions, setMarkedQuestions] = useState<Record<string, boolean>>({});
  const [visitedQuestions, setVisitedQuestions] = useState<Record<string, boolean>>({ "0": true });
  const [timeRemaining, setTimeRemaining] = useState<number>(1800); // in seconds
  const [startedAt, setStartedAt] = useState<string>("");
  const [attemptSessionToken, setAttemptSessionToken] = useState("");
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const quizId = params.id;
  const storageKey = `quizzy_quiz_progress_${quizId}`;

  // 1. Fetch quiz from API
  useEffect(() => {
    async function loadQuiz() {
      try {
        const res = await fetch(`/api/quizzes/${quizId}`);
        if (!res.ok) {
          throw new Error("Quiz not found");
        }
        const data = await res.json();
        const loadedQuiz: QuizDetails = data.quiz;
        setQuiz(loadedQuiz);

        // Check local storage for persistent attempt
        const savedProgress = localStorage.getItem(storageKey);
        let resumeToken: string | undefined;
        if (savedProgress) {
          try {
            const parsed = JSON.parse(savedProgress);
            setSelectedAnswers(parsed.selectedAnswers || {});
            setMarkedQuestions(parsed.markedQuestions || {});
            setVisitedQuestions(parsed.visitedQuestions || { "0": true });
            if (typeof parsed.timeRemaining === "number" && parsed.timeRemaining > 0) {
              setTimeRemaining(parsed.timeRemaining);
            } else {
              setTimeRemaining(loadedQuiz.durationMinutes * 60);
            }
            if (typeof parsed.currentIndex === "number") {
              setCurrentIndex(parsed.currentIndex);
            }
            if (typeof parsed.attemptSessionToken === "string") {
              resumeToken = parsed.attemptSessionToken;
            }
          } catch {
            setTimeRemaining(loadedQuiz.durationMinutes * 60);
          }
        } else {
          setTimeRemaining(loadedQuiz.durationMinutes * 60);
        }

        const sessionResponse = await fetch(`/api/quizzes/${quizId}/start`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resumeToken }),
        });
        const sessionData = await sessionResponse.json();
        if (!sessionResponse.ok) {
          throw new Error(sessionData.error || "Unable to start quiz attempt.");
        }
        setStartedAt(sessionData.startedAt);
        setAttemptSessionToken(sessionData.sessionToken);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to load quiz";
        setError(msg);
      } finally {
        setLoading(false);
      }
    }

    loadQuiz();
  }, [quizId, storageKey]);

  // 2. Local storage persistence (TC4.3)
  useEffect(() => {
    if (!quiz || !attemptSessionToken) return;
    const progressData = {
      selectedAnswers,
      markedQuestions,
      visitedQuestions,
      timeRemaining,
      currentIndex,
      startedAt,
      attemptSessionToken,
    };
    localStorage.setItem(storageKey, JSON.stringify(progressData));
  }, [selectedAnswers, markedQuestions, visitedQuestions, timeRemaining, currentIndex, startedAt, attemptSessionToken, quiz, storageKey]);

  // 3. Mark current question as visited
  useEffect(() => {
    setVisitedQuestions((prev) => ({
      ...prev,
      [currentIndex.toString()]: true,
    }));
  }, [currentIndex]);

  // 4. Timer Countdown & Auto-Submit (TC4.2)
  const handleSubmit = useCallback(async () => {
    if (submitting || !quiz || !attemptSessionToken) return;
    setSubmitting(true);

    try {
      if (timerRef.current) clearInterval(timerRef.current);

      // Build user answers array
      const userAnswers = quiz.questions.map((q) => ({
        questionId: q.id,
        selectedIndex: selectedAnswers[q.id] !== undefined ? selectedAnswers[q.id] : null,
      }));

      const res = await fetch(`/api/quizzes/${quiz.id}/attempt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userAnswers,
          attemptSessionToken,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to submit attempt");
      }

      const data = await res.json();
      localStorage.removeItem(storageKey);
      toast(t("Quiz submitted successfully!", "प्रश्नोत्तरी सफलतापूर्वक सबमिट की गई!"));
      router.push(data.reportUrl || "/dashboard");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to submit quiz";
      toast(msg, "error");
      setSubmitting(false);
    }
  }, [quiz, submitting, attemptSessionToken, selectedAnswers, storageKey, router, toast, t]);

  useEffect(() => {
    if (!quiz || loading) return;

    timerRef.current = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          toast(t("Time is up! Auto-submitting quiz...", "समय समाप्त! प्रश्नोत्तरी स्वतः सबमिट हो रही है..."), "info");
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [quiz, loading, handleSubmit, toast, t]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1120px] px-4 py-24 text-center">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-[#2563EB] border-r-transparent"></div>
        <p className="mt-3 text-sm text-[#475569]">{t("Loading quiz test engine...", "प्रश्नोत्तरी इंजन लोड हो रहा है...")}</p>
      </div>
    );
  }

  if (error || !quiz) {
    return (
      <div className="mx-auto max-w-[500px] px-4 py-24 text-center">
        <Card className="p-8">
          <AlertTriangle className="h-10 w-10 text-red-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-[#0F2A5C] mb-2">{t("Quiz Unavailable", "प्रश्नोत्तरी उपलब्ध नहीं है")}</h2>
          <p className="text-xs text-[#64748B] mb-6">{error || t("Unable to find the requested quiz.", "अनुरोधित प्रश्नोत्तरी नहीं मिली।")}</p>
          <Link href="/marketplace">
            <Button variant="primary">{t("Back to Marketplace", "मार्केटप्लेस पर वापस")}</Button>
          </Link>
        </Card>
      </div>
    );
  }

  // 5. Schedule check: "Starts soon" or "Ended"
  const status = getQuizStatus(quiz.startAt, quiz.endAt);

  if (status === "upcoming") {
    return (
      <div className="mx-auto max-w-[550px] px-4 py-24 text-center">
        <Card className="p-8 space-y-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FEF3C7] text-[#92400E] mx-auto">
            <Clock className="h-6 w-6" />
          </div>
          <h2 className="text-2xl font-bold text-[#0F2A5C]">{t("Starts soon", "जल्द शुरू होगा")}</h2>
          <p className="text-sm text-[#475569]">
            {t("This quiz is scheduled to start at:", "यह प्रश्नोत्तरी शुरू होने के लिए निर्धारित है:")}{" "}
            <strong>{formatQuizDate(quiz.startAt)}</strong>
          </p>
          <div className="pt-2">
            <Link href="/marketplace">
              <Button variant="primary">{t("Explore Other Quizzes", "अन्य प्रश्नोत्तरी देखें")}</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  if (status === "ended") {
    return (
      <div className="mx-auto max-w-[550px] px-4 py-24 text-center">
        <Card className="p-8 space-y-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F1F5F9] text-[#475569] mx-auto">
            <Clock className="h-6 w-6" />
          </div>
          <h2 className="text-2xl font-bold text-[#0F2A5C]">{t("Ended", "समाप्त")}</h2>
          <p className="text-sm text-[#475569]">
            {t("This competition ended on:", "यह प्रतियोगिता समाप्त हो गई:")}{" "}
            <strong>{formatQuizDate(quiz.endAt)}</strong>
          </p>
          <div className="pt-2">
            <Link href="/marketplace">
              <Button variant="primary">{t("Return to Marketplace", "मार्केटप्लेस पर वापस")}</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const questions = Array.isArray(quiz.questions) ? quiz.questions : [];
  const currentQuestion = questions[currentIndex] || questions[0];

  if (!currentQuestion) {
    return (
      <div className="mx-auto max-w-[550px] px-4 py-24 text-center">
        <Card className="p-8 space-y-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#2563EB] mx-auto">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h2 className="text-2xl font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
            {t("No Questions Available", "कोई प्रश्न उपलब्ध नहीं है")}
          </h2>
          <p className="text-sm text-[#475569] dark:text-[#A1A1AA]">
            {t(
              "This quiz does not have any questions added yet. Please check back later.",
              "इस क्विज़ में अभी तक कोई प्रश्न नहीं जोड़ा गया है। कृपया बाद में पुनः प्रयास करें।"
            )}
          </p>
          <div className="pt-2">
            <Link href="/marketplace">
              <Button variant="primary">{t("Return to Marketplace", "मार्केटप्लेस पर वापस")}</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const totalQuestions = questions.length;
  const currentSelectedOption = selectedAnswers[currentQuestion.id];
  const isCurrentMarked = !!markedQuestions[currentQuestion.id];

  // Format Timer MM:SS
  const minutes = Math.floor(timeRemaining / 60);
  const seconds = timeRemaining % 60;
  const isTimerCritical = timeRemaining < 120; // Red if < 2 minutes

  // Question navigation handlers
  const handleSelectOption = (optIdx: number) => {
    setSelectedAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optIdx,
    }));
  };

  const handleClearAnswer = () => {
    setSelectedAnswers((prev) => {
      const next = { ...prev };
      delete next[currentQuestion.id];
      return next;
    });
  };

  const handleToggleMark = () => {
    setMarkedQuestions((prev) => ({
      ...prev,
      [currentQuestion.id]: !prev[currentQuestion.id],
    }));
  };

  // Compute question palette status
  const getQuestionPaletteStatus = (qId: string, index: number): "answered" | "marked" | "not-answered" | "not-visited" => {
    const isAns = selectedAnswers[qId] !== undefined && selectedAnswers[qId] !== null;
    const isMark = !!markedQuestions[qId];
    const isVisited = !!visitedQuestions[index.toString()];

    if (isMark) return "marked";
    if (isAns) return "answered";
    if (isVisited) return "not-answered";
    return "not-visited";
  };

  // Palette counts
  let answeredCount = 0;
  let markedCount = 0;
  let notAnsweredCount = 0;
  let notVisitedCount = 0;

  quiz.questions.forEach((q, idx) => {
    const st = getQuestionPaletteStatus(q.id, idx);
    if (st === "answered") answeredCount++;
    else if (st === "marked") markedCount++;
    else if (st === "not-answered") notAnsweredCount++;
    else notVisitedCount++;
  });

  return (
    <div
      className="min-h-screen bg-[#F8FAFC] pb-16 select-none"
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
      onPaste={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
    >
      {/* 1. TOP BAR */}
      <div className="sticky top-0 z-40 w-full border-b border-[#E2E8F0] bg-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-4 sm:px-6">
          {/* Quiz Title */}
          <div className="flex items-center gap-3">
            <h1 className="text-sm sm:text-base font-bold text-[#0F2A5C] truncate max-w-[200px] sm:max-w-md">
              {language === "hi" && quiz.titleHi ? quiz.titleHi : quiz.titleEn}
            </h1>
          </div>

          {/* Timer & Question Progress */}
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="text-right">
              <span className="text-[11px] font-semibold text-[#64748B] uppercase block">
                {t("Question", "प्रश्न")} {currentIndex + 1} {t("of", "में से")} {totalQuestions}
              </span>
            </div>

            {/* Timer MM:SS (Red <2 min) */}
            <div
              className={`flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 font-mono text-sm font-bold border transition-colors ${
                isTimerCritical
                  ? "border-red-300 bg-red-50 text-red-600 animate-pulse"
                  : "border-[#E2E8F0] bg-[#F8FAFC] text-[#0F2A5C]"
              }`}
            >
              <Clock className={`h-4 w-4 ${isTimerCritical ? "text-red-600" : "text-[#2563EB]"}`} />
              <span>
                {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
              </span>
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsSubmitModalOpen(true)}
              className="bg-[#2563EB] hover:bg-[#1D4ED8]"
            >
              {t("Submit Quiz", "सबमिट करें")}
            </Button>
          </div>
        </div>

        {/* Top Progress Bar */}
        <div className="w-full bg-[#E2E8F0] h-1.5">
          <div
            className="bg-[#2563EB] h-1.5 transition-all duration-300"
            style={{ width: `${((currentIndex + 1) / totalQuestions) * 100}%` }}
          />
        </div>
      </div>

      {/* 2. MAIN WORKSPACE: QUESTION AREA + RIGHT SIDEBAR PALETTE */}
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: QUESTION & OPTIONS */}
          <div className="lg:col-span-8 space-y-6">
            {/* Before you begin notice box */}
            <div className="rounded-2xl border border-[#DBEAFE] bg-[#EFF6FF] p-4 text-xs text-[#0F2A5C] space-y-2">
              <div className="flex items-center gap-2 font-bold text-xs sm:text-sm text-[#2563EB]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{t("Before you begin", "शुरू करने से पहले")}</span>
              </div>
              <ul className="list-disc list-inside space-y-1 text-[#475569] pl-1 leading-relaxed">
                <li>{t("The timer starts as soon as you begin the quiz.", "क्विज़ शुरू करते ही समय गिनना शुरू हो जाएगा।")}</li>
                <li>{t("Your answers are saved automatically as you answer.", "आपके जवाब देते ही वे अपने-आप सहेजे जाएंगे।")}</li>
                <li>{t("You can switch between English and Nepali at any time during the quiz.", "क्विजको समयमा तपाईं जुनसुकै बेला अंग्रेजी र नेपाली भाषा बीच परिवर्तन गर्न सक्नुहुन्छ।")}</li>
                <li>{t("Auto-submission triggers automatically when the countdown timer reaches zero.", "टाइमर शून्य पर पहुंचते ही स्वतः सबमिशन सक्रिय हो जाएगा।")}</li>
              </ul>
            </div>

            <div className="p-6 sm:p-8 bg-white dark:bg-[#121215] border border-[#E2E8F0] dark:border-[#27272A] rounded-2xl shadow-sm">
              {/* Question Header */}
              <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-[#E2E8F0]">
                <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                  {t("Question", "प्रश्न")} {currentIndex + 1}
                </span>
                <span className="text-xs font-semibold text-[#64748B]">
                  {currentQuestion.marks} {t("mark(s)", "अंक")}
                </span>
              </div>

              {/* Question Text (Bilingual) */}
              <div className="space-y-2 mb-8">
                <h2 className="text-base sm:text-lg font-bold text-[#0F2A5C] leading-snug">
                  {currentQuestion.textEn}
                </h2>
                {currentQuestion.textHi && (
                  <p className="text-sm text-[#475569] leading-relaxed">
                    {currentQuestion.textHi}
                  </p>
                )}
              </div>

              {/* Options as Static Radio Cards */}
              <div className="space-y-3">
                {currentQuestion.options.map((opt, optIdx) => {
                  const isSelected = currentSelectedOption === optIdx;

                  return (
                    <div
                      key={optIdx}
                      onClick={() => handleSelectOption(optIdx)}
                      className={`flex items-center gap-3.5 p-4 rounded-xl border cursor-pointer transition-colors ${
                        isSelected
                          ? "border-[#2563EB] ring-1 ring-[#2563EB] bg-[#EFF6FF] text-[#0F2A5C]"
                          : "border-[#E2E8F0] bg-white hover:border-[#2563EB] hover:bg-[#F8FAFC]"
                      }`}
                    >
                      {/* Radio Circle */}
                      <div
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          isSelected
                            ? "border-[#2563EB] bg-[#2563EB]"
                            : "border-[#CBD5E1] bg-white"
                        }`}
                      >
                        {isSelected && <span className="h-2 w-2 rounded-full bg-white"></span>}
                      </div>

                      {/* Option Text */}
                      <div className="flex-1 text-xs sm:text-sm font-medium">
                        <span>{opt.textEn}</span>
                        {opt.textHi && (
                          <span className="block text-xs text-[#64748B] mt-0.5">
                            {opt.textHi}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 3. BOTTOM CONTROLS */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-white border border-[#E2E8F0]">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                >
                  <ArrowLeft className="h-4 w-4 mr-1" />
                  <span>{t("Previous", "पिछला")}</span>
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleToggleMark}
                  className={isCurrentMarked ? "bg-[#FFEDD5] text-[#C2410C]" : ""}
                >
                  <Bookmark className="h-4 w-4 mr-1" />
                  <span>{isCurrentMarked ? t("Unmark", "चिह्न हटाएं") : t("Mark for Review", "समीक्षा के लिए चिह्नित करें")}</span>
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClearAnswer}
                  disabled={currentSelectedOption === undefined || currentSelectedOption === null}
                >
                  <RotateCcw className="h-4 w-4 mr-1" />
                  <span>{t("Clear", "साफ़ करें")}</span>
                </Button>
              </div>

              <div className="flex items-center gap-2">
                {currentIndex < totalQuestions - 1 ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setCurrentIndex((prev) => Math.min(totalQuestions - 1, prev + 1))}
                  >
                    <span>{t("Next", "अगला")}</span>
                    <ArrowRight className="h-4 w-4 ml-1" />
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setIsSubmitModalOpen(true)}
                  >
                    <span>{t("Finish & Submit", "समाप्त करें और सबमिट करें")}</span>
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: SIDEBAR PALETTE */}
          <div className="lg:col-span-4 space-y-4">
            <div className="p-5 bg-white dark:bg-[#121215] border border-[#E2E8F0] dark:border-[#27272A] rounded-2xl shadow-sm">
              <h3 className="text-sm font-bold text-[#0F2A5C] mb-4 pb-2 border-b border-[#E2E8F0]">
                {t("Question Palette", "प्रश्न पैलेट")}
              </h3>

              {/* Legend */}
              <div className="grid grid-cols-2 gap-2.5 text-xs text-[#475569] mb-5">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-md bg-[#DCFCE7] border border-[#86EFAC]"></span>
                  <span>{t("Answered", "उत्तर दिया")} ({answeredCount})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-md bg-[#F1F5F9] border border-[#CBD5E1]"></span>
                  <span>{t("Not Answered", "उत्तर नहीं दिया")} ({notAnsweredCount})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-md bg-[#FFEDD5] border border-[#FDBA74]"></span>
                  <span>{t("Marked", "चिह्नित")} ({markedCount})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-md bg-white border border-[#E2E8F0]"></span>
                  <span>{t("Not Visited", "नहीं देखा")} ({notVisitedCount})</span>
                </div>
              </div>

              {/* Palette Grid (TC4.5) */}
              <div className="grid grid-cols-5 sm:grid-cols-6 gap-2 max-h-72 overflow-y-auto pr-1">
                {quiz.questions.map((q, idx) => {
                  const paletteStatus = getQuestionPaletteStatus(q.id, idx);
                  const isCurrent = currentIndex === idx;

                  let colorClasses = "bg-white border-[#E2E8F0] text-[#64748B]";
                  if (paletteStatus === "answered") {
                    colorClasses = "bg-[#DCFCE7] border-[#86EFAC] text-[#166534] font-bold";
                  } else if (paletteStatus === "marked") {
                    colorClasses = "bg-[#FFEDD5] border-[#FDBA74] text-[#C2410C] font-bold";
                  } else if (paletteStatus === "not-answered") {
                    colorClasses = "bg-[#F1F5F9] border-[#CBD5E1] text-[#475569]";
                  }

                  return (
                    <button
                      key={q.id || idx}
                      onClick={() => setCurrentIndex(idx)}
                      className={`h-9 w-full rounded-lg border text-xs font-semibold flex items-center justify-center transition-all ${colorClasses} ${
                        isCurrent ? "ring-2 ring-[#2563EB] ring-offset-1" : ""
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Submit CTA in Sidebar */}
              <div className="mt-6 pt-4 border-t border-[#E2E8F0]">
                <Button
                  variant="primary"
                  className="w-full"
                  onClick={() => setIsSubmitModalOpen(true)}
                >
                  {t("Submit Examination", "परीक्षा सबमिट करें")}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SUBMISSION CONFIRMATION MODAL */}
      {isSubmitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-[#E2E8F0] animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] mb-4">
              <h3 className="text-base font-bold text-[#0F2A5C]">
                {t("Submit Quiz", "प्रश्नोत्तरी सबमिट करें")}
              </h3>
              <button
                onClick={() => setIsSubmitModalOpen(false)}
                className="text-[#94A3B8] hover:text-[#0F2A5C]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <p className="text-xs sm:text-sm text-[#475569]">
                {t(
                  "Are you sure you want to finish and submit your quiz? You will not be able to change your answers after submission.",
                  "क्या आप वाकई अपनी प्रश्नोत्तरी समाप्त और सबमिट करना चाहते हैं? सबमिशन के बाद आप अपने उत्तर नहीं बदल पाएंगे।"
                )}
              </p>

              {/* Summary Stats */}
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[#64748B] block">{t("Answered", "उत्तर दिया")}</span>
                  <strong className="text-[#166534] text-sm">{answeredCount}</strong>
                </div>
                <div>
                  <span className="text-[#64748B] block">{t("Not Answered", "उत्तर नहीं दिया")}</span>
                  <strong className="text-[#475569] text-sm">{notAnsweredCount}</strong>
                </div>
                <div>
                  <span className="text-[#64748B] block">{t("Marked for Review", "समीक्षा के लिए चिह्नित")}</span>
                  <strong className="text-[#C2410C] text-sm">{markedCount}</strong>
                </div>
                <div>
                  <span className="text-[#64748B] block">{t("Time Remaining", "शेष समय")}</span>
                  <strong className="text-[#0F2A5C] text-sm font-mono">
                    {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
                  </strong>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#E2E8F0] flex items-center justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsSubmitModalOpen(false)}
                disabled={submitting}
              >
                {t("Keep Reviewing", "समीक्षा जारी रखें")}
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleSubmit}
                disabled={submitting}
              >
                {submitting ? t("Submitting...", "सबमिट हो रहा है...") : t("Confirm & Submit", "पुष्टि करें और सबमिट करें")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
