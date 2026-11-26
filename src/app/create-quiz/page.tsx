"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Trash2,
  Edit2,
  MoveUp,
  MoveDown,
  Eye,
  X,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { QuizCard } from "@/components/quiz/quiz-card";
import { useLanguage } from "@/context/language-context";
import { useToast } from "@/context/toast-context";
import {
  SUBJECT_OPTIONS,
  QuizBasicSchema,
  QuestionSchema,
  QuizCreateSchema,
  QuestionFormValues,
} from "@/lib/validations/quiz";

const DEFAULT_OPTIONS = [
  { textEn: "", textHi: "" },
  { textEn: "", textHi: "" },
  { textEn: "", textHi: "" },
  { textEn: "", textHi: "" },
];

function CreateQuizContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editQuizId = searchParams.get("edit");
  const { t } = useLanguage();
  const { toast } = useToast();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitting, setSubmitting] = useState(false);

  // Step 1: Basic details
  const [titleEn, setTitleEn] = useState("");
  const [titleHi, setTitleHi] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [descriptionHi, setDescriptionHi] = useState("");
  const [instructions, setInstructions] = useState("");
  const [subject, setSubject] = useState<(typeof SUBJECT_OPTIONS)[number]>("GK");
  const [language, setLanguage] = useState<"EN" | "HI" | "BOTH">("EN");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [passingPercent, setPassingPercent] = useState(40);
  const [negativeMarking, setNegativeMarking] = useState(false);
  const [negativeMarksPerWrong, setNegativeMarksPerWrong] = useState(0.25);
  const [certificateEnabled, setCertificateEnabled] = useState(true);
  const [startAt, setStartAt] = useState("2026-11-17T20:00");
  const [endAt, setEndAt] = useState("2026-11-30T12:00");
  const [isChallenge, setIsChallenge] = useState(false);
  const [isPartner, setIsPartner] = useState(false);

  // Errors for Step 1
  const [step1Errors, setStep1Errors] = useState<Record<string, string>>({});

  // Step 2: Questions list
  const [questions, setQuestions] = useState<QuestionFormValues[]>([]);
  const [step2Error, setStep2Error] = useState<string | null>(null);

  // Question editing / adding modal state
  const [isQuestionModalOpen, setIsQuestionModalOpen] = useState(false);
  const [editingQuestionIndex, setEditingQuestionIndex] = useState<number | null>(null);
  const [questionTextEn, setQuestionTextEn] = useState("");
  const [questionTextHi, setQuestionTextHi] = useState("");
  const [options, setOptions] = useState(DEFAULT_OPTIONS);
  const [correctIndex, setCorrectIndex] = useState<number>(0);
  const [marks, setMarks] = useState(1);
  const [explanation, setExplanation] = useState("");
  const [modalError, setModalError] = useState<string | null>(null);

  // Preview question modal state
  const [previewQuestion, setPreviewQuestion] = useState<QuestionFormValues | null>(null);

  // Load existing quiz when ?edit=<id> is provided
  useEffect(() => {
    if (!editQuizId) return;
    fetch(`/api/quizzes/${editQuizId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const q = d?.quiz;
        if (!q) return;
        setTitleEn(q.titleEn || "");
        setTitleHi(q.titleHi || "");
        setDescriptionEn(q.descriptionEn || "");
        setDescriptionHi(q.descriptionHi || "");
        setInstructions(q.instructions || "");
        if (SUBJECT_OPTIONS.includes(q.subject)) setSubject(q.subject);
        if (q.language) setLanguage(q.language);
        if (q.durationMinutes) setDurationMinutes(q.durationMinutes);
        if (q.passingPercent) setPassingPercent(q.passingPercent);
        setNegativeMarking(Boolean(q.negativeMarking));
        setNegativeMarksPerWrong(Number(q.negativeMarksPerWrong || 0.25));
        setCertificateEnabled(q.certificateEnabled !== false);
        setIsChallenge(Boolean(q.isChallenge));
        setIsPartner(Boolean(q.isPartner));
        if (Array.isArray(q.questions)) setQuestions(q.questions);
      })
      .catch(() => {});
  }, [editQuizId]);

  // Handle Step 1 validation
  const handleProceedToStep2 = () => {
    const basicData = {
      titleEn: titleEn.trim(),
      titleHi: titleHi.trim(),
      descriptionEn: descriptionEn.trim(),
      descriptionHi: descriptionHi.trim(),
      instructions: instructions.trim(),
      subject,
      language,
      durationMinutes,
      passingPercent,
      negativeMarking,
      negativeMarksPerWrong: negativeMarking ? negativeMarksPerWrong : 0,
      certificateEnabled,
      startAt: startAt ? new Date(startAt).toISOString() : null,
      endAt: endAt ? new Date(endAt).toISOString() : null,
      isChallenge,
      isPartner,
    };

    const res = QuizBasicSchema.safeParse(basicData);
    if (!res.success) {
      const formattedErrors: Record<string, string> = {};
      res.error.issues.forEach((err) => {
        if (err.path[0]) {
          formattedErrors[err.path[0].toString()] = err.message;
        }
      });
      setStep1Errors(formattedErrors);
      return;
    }

    setStep1Errors({});
    setStep(2);
  };

  // Open modal to add question
  const openAddQuestionModal = () => {
    setEditingQuestionIndex(null);
    setQuestionTextEn("");
    setQuestionTextHi("");
    setOptions([
      { textEn: "", textHi: "" },
      { textEn: "", textHi: "" },
      { textEn: "", textHi: "" },
      { textEn: "", textHi: "" },
    ]);
    setCorrectIndex(0);
    setMarks(1);
    setExplanation("");
    setModalError(null);
    setIsQuestionModalOpen(true);
  };

  // Open modal to edit question
  const openEditQuestionModal = (index: number) => {
    const q = questions[index];
    setEditingQuestionIndex(index);
    setQuestionTextEn(q.textEn);
    setQuestionTextHi(q.textHi || "");
    setOptions(q.options.map((opt) => ({ textEn: opt.textEn, textHi: opt.textHi || "" })));
    setCorrectIndex(q.correctIndex);
    setMarks(q.marks);
    setExplanation(q.explanation || "");
    setModalError(null);
    setIsQuestionModalOpen(true);
  };

  // Save question from modal
  const handleSaveQuestion = () => {
    const questionData = {
      textEn: questionTextEn.trim(),
      textHi: questionTextHi.trim(),
      options: options.map((opt) => ({
        textEn: opt.textEn.trim(),
        textHi: opt.textHi?.trim() || "",
      })),
      correctIndex,
      marks,
      explanation: explanation.trim(),
    };

    const res = QuestionSchema.safeParse(questionData);
    if (!res.success) {
      setModalError(res.error.issues[0]?.message || "Please verify question fields");
      return;
    }

    if (editingQuestionIndex !== null) {
      // Update existing
      setQuestions((prev) => {
        const next = [...prev];
        next[editingQuestionIndex] = {
          ...next[editingQuestionIndex],
          ...res.data,
        };
        return next;
      });
    } else {
      // Add new
      setQuestions((prev) => [
        ...prev,
        { ...res.data, id: `temp-q-${Date.now()}` },
      ]);
    }

    setStep2Error(null);
    setIsQuestionModalOpen(false);
  };

  // Delete question
  const handleDeleteQuestion = (index: number) => {
    setQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  // Reorder question
  const handleMoveQuestion = (index: number, direction: "up" | "down") => {
    if (
      (direction === "up" && index === 0) ||
      (direction === "down" && index === questions.length - 1)
    ) {
      return;
    }

    setQuestions((prev) => {
      const next = [...prev];
      const targetIndex = direction === "up" ? index - 1 : index + 1;
      const temp = next[index];
      next[index] = next[targetIndex];
      next[targetIndex] = temp;
      return next;
    });
  };

  // Handle Step 2 proceed
  const handleProceedToStep3 = () => {
    if (questions.length === 0) {
      setStep2Error(t("Quiz must contain at least 1 question", "प्रश्नोत्तरी में कम से कम 1 प्रश्न होना चाहिए"));
      return;
    }
    setStep2Error(null);
    setStep(3);
  };

  // Submit quiz (Draft or Published)
  const handleSubmitQuiz = async (status: "DRAFT" | "PUBLISHED") => {
    const payload = {
      titleEn: titleEn.trim(),
      titleHi: titleHi.trim(),
      descriptionEn: descriptionEn.trim(),
      descriptionHi: descriptionHi.trim(),
      instructions: instructions.trim(),
      subject,
      language,
      durationMinutes,
      passingPercent,
      negativeMarking,
      negativeMarksPerWrong: negativeMarking ? negativeMarksPerWrong : 0,
      certificateEnabled,
      startAt: startAt ? new Date(startAt).toISOString() : null,
      endAt: endAt ? new Date(endAt).toISOString() : null,
      isChallenge,
      isPartner,
      status,
      questions,
    };

    // Full Zod validation
    const validation = QuizCreateSchema.safeParse(payload);
    if (!validation.success) {
      toast(validation.error.issues[0]?.message || "Validation failed", "error");
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = editQuizId ? `/api/quizzes/${editQuizId}` : "/api/quizzes";
      const method = editQuizId ? "PUT" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to save quiz");
      }

      toast(
        status === "PUBLISHED"
          ? t("Quiz published successfully!", "प्रश्नोत्तरी सफलतापूर्वक प्रकाशित हुई!")
          : t("Quiz saved as Unlisted (Draft)!", "प्रश्नोत्तरी अनलिस्टेड (ड्राफ्ट) के रूप में सहेजी गई!")
      );

      if (status === "PUBLISHED") {
        router.push("/dashboard");
      } else {
        router.push("/dashboard?tab=my-quizzes");
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to save quiz";
      toast(message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1120px] px-4 sm:px-6 py-8">
      {/* Top Header */}
      <div className="flex items-center justify-between mb-8 pb-4 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-[#0F2A5C]">
              {t("Create Quiz", "प्रश्नोत्तरी बनाएं")}
            </h1>
            <p className="text-xs text-[#64748B]">
              {t("Build, configure, and publish tests for learners", "शिक्षार्थियों के लिए परीक्षण बनाएं और प्रकाशित करें")}
            </p>
          </div>
        </div>

        {/* Step Indicator */}
        <div className="hidden sm:flex items-center gap-2">
          {[
            { num: 1, label: t("Basic Info", "मूल जानकारी") },
            { num: 2, label: t("Questions", "प्रश्न") },
            { num: 3, label: t("Review", "समीक्षा") },
          ].map((st) => (
            <div key={st.num} className="flex items-center gap-2">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                  step === st.num
                    ? "bg-[#2563EB] text-white"
                    : step > st.num
                    ? "bg-[#DCFCE7] text-[#166534]"
                    : "bg-[#F1F5F9] text-[#64748B]"
                }`}
              >
                {step > st.num ? "✓" : st.num}
              </span>
              <span
                className={`text-xs font-medium ${
                  step === st.num ? "text-[#0F2A5C] font-semibold" : "text-[#64748B]"
                }`}
              >
                {st.label}
              </span>
              {st.num < 3 && <span className="h-px w-6 bg-[#E2E8F0]"></span>}
            </div>
          ))}
        </div>
      </div>

      {/* STEP 1: BASIC INFORMATION */}
      {step === 1 && (
        <Card className="p-6 sm:p-8 bg-white border border-[#E2E8F0] rounded-2xl shadow-sm">
          <h2 className="text-lg font-bold text-[#0F2A5C] mb-6 pb-2 border-b border-[#E2E8F0]">
            {t("Step 1: Basic Information", "चरण 1: मूल जानकारी")}
          </h2>

          <div className="space-y-6">
            {/* Title EN & HI */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-[#0F2A5C] mb-1.5 block">
                  {t("Quiz Title (English) *", "प्रश्नोत्तरी शीर्षक (अंग्रेज़ी) *")}
                </label>
                <Input
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  placeholder="e.g. World Map (Global Geography)"
                  className={step1Errors.titleEn ? "border-red-500" : ""}
                />
                {step1Errors.titleEn && (
                  <p className="text-xs text-red-600 mt-1">{step1Errors.titleEn}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-[#0F2A5C] mb-1.5 block">
                  {t("Quiz Title (Hindi / Bilingual)", "प्रश्नोत्तरी शीर्षक (हिन्दी / द्विभाषी)")}
                </label>
                <Input
                  value={titleHi}
                  onChange={(e) => setTitleHi(e.target.value)}
                  placeholder="e.g. विश्व मानचित्र (World Map)"
                />
              </div>
            </div>

            {/* Description EN & HI */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-[#0F2A5C] mb-1.5 block">
                  {t("Description (English) *", "विवरण (अंग्रेज़ी) *")}
                </label>
                <textarea
                  rows={3}
                  value={descriptionEn}
                  onChange={(e) => setDescriptionEn(e.target.value)}
                  placeholder="Describe the topics and key knowledge areas tested..."
                  className={`w-full rounded-[10px] border p-3 text-xs sm:text-sm text-[#0F2A5C] focus:outline-none focus:ring-2 focus:ring-[#2563EB] ${
                    step1Errors.descriptionEn ? "border-red-500" : "border-[#E2E8F0]"
                  }`}
                />
                {step1Errors.descriptionEn && (
                  <p className="text-xs text-red-600 mt-1">{step1Errors.descriptionEn}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-[#0F2A5C] mb-1.5 block">
                  {t("Description (Hindi)", "विवरण (हिन्दी)")}
                </label>
                <textarea
                  rows={3}
                  value={descriptionHi}
                  onChange={(e) => setDescriptionHi(e.target.value)}
                  placeholder="परीक्षण किए जाने वाले प्रमुख विषयों का विवरण लिखें..."
                  className="w-full rounded-[10px] border border-[#E2E8F0] p-3 text-xs sm:text-sm text-[#0F2A5C] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
            </div>

            {/* Subject, Language, Duration, Passing% */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="text-xs font-semibold text-[#0F2A5C] mb-1.5 block">
                  {t("Subject *", "विषय *")}
                </label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value as (typeof SUBJECT_OPTIONS)[number])}
                  className="w-full h-10 px-3 rounded-[10px] border border-[#E2E8F0] bg-white text-xs sm:text-sm text-[#0F2A5C] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                >
                  {SUBJECT_OPTIONS.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#0F2A5C] mb-1.5 block">
                  {t("Language *", "भाषा *")}
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as "EN" | "HI" | "BOTH")}
                  className="w-full h-10 px-3 rounded-[10px] border border-[#E2E8F0] bg-white text-xs sm:text-sm text-[#0F2A5C] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                >
                  <option value="EN">English (EN)</option>
                  <option value="HI">Hindi (HI)</option>
                  <option value="BOTH">Bilingual (EN + HI)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#0F2A5C] mb-1.5 block">
                  {t("Duration (Minutes) *", "अवधि (मिनट) *")}
                </label>
                <Input
                  type="number"
                  min={1}
                  max={180}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#0F2A5C] mb-1.5 block">
                  {t("Passing Percentage (%) *", "उत्तीर्ण प्रतिशत (%) *")}
                </label>
                <Input
                  type="number"
                  min={1}
                  max={100}
                  value={passingPercent}
                  onChange={(e) => setPassingPercent(Number(e.target.value))}
                />
              </div>
            </div>

            {/* Start and End Datetime */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-[#0F2A5C] mb-1.5 block">
                  {t("Scheduled Start (IST)", "शुरू होने का समय (IST)")}
                </label>
                <Input
                  type="datetime-local"
                  value={startAt}
                  onChange={(e) => setStartAt(e.target.value)}
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#0F2A5C] mb-1.5 block">
                  {t("Scheduled End (IST)", "समाप्त होने का समय (IST)")}
                </label>
                <Input
                  type="datetime-local"
                  value={endAt}
                  onChange={(e) => setEndAt(e.target.value)}
                />
              </div>
            </div>

            {/* Examination Instructions */}
            <div>
              <label className="text-xs font-semibold text-[#0F2A5C] mb-1.5 block">
                {t("Exam Instructions (Optional)", "परीक्षा निर्देश (वैकल्पिक)")}
              </label>
              <textarea
                rows={2}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g., Each question carries 1 mark. Do not refresh the browser during the exam."
                className="w-full rounded-[10px] border border-[#E2E8F0] p-3 text-xs sm:text-sm text-[#0F2A5C] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>

            {/* Toggles: Negative Marking, Certificate, Challenge, Partner */}
            <div className="flex flex-wrap items-center gap-6 pt-2">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#0F2A5C]">
                <input
                  type="checkbox"
                  checked={negativeMarking}
                  onChange={(e) => setNegativeMarking(e.target.checked)}
                  className="rounded border-[#E2E8F0] text-[#F97316] focus:ring-[#F97316] h-4 w-4"
                />
                <span>{t("Enable Negative Marking", "नकारात्मक अंकन सक्षम करें")}</span>
              </label>

              {negativeMarking && (
                <div className="flex items-center gap-2">
                  <label className="text-xs font-medium text-[#475569]">Penalty per wrong answer:</label>
                  <Input
                    type="number"
                    step="0.25"
                    min="0"
                    max="5"
                    value={negativeMarksPerWrong}
                    onChange={(e) => setNegativeMarksPerWrong(Number(e.target.value) || 0)}
                    className="w-20 h-8 text-xs"
                  />
                </div>
              )}

              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#0F2A5C]">
                <input
                  type="checkbox"
                  checked={certificateEnabled}
                  onChange={(e) => setCertificateEnabled(e.target.checked)}
                  className="rounded border-[#E2E8F0] text-[#166534] focus:ring-[#166534] h-4 w-4"
                />
                <span>{t("Issue Certificate on Pass", "उत्तीर्ण होने पर प्रमाणपत्र जारी करें")}</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#0F2A5C]">
                <input
                  type="checkbox"
                  checked={isChallenge}
                  onChange={(e) => setIsChallenge(e.target.checked)}
                  className="rounded border-[#E2E8F0] text-[#2563EB] focus:ring-[#2563EB] h-4 w-4"
                />
                <span>{t("Mark as Challenge (Gold Ribbon)", "चुनौती के रूप में चिह्नित करें (स्वर्ण रिबन)")}</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#0F2A5C]">
                <input
                  type="checkbox"
                  checked={isPartner}
                  onChange={(e) => setIsPartner(e.target.checked)}
                  className="rounded border-[#E2E8F0] text-[#2563EB] focus:ring-[#2563EB] h-4 w-4"
                />
                <span>{t("Partner Quiz (Featured Organization)", "पार्टनर प्रश्नोत्तरी (विशेष संगठन)")}</span>
              </label>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-[#E2E8F0] flex justify-end">
            <Button variant="primary" onClick={handleProceedToStep2}>
              <span>{t("Next: Add Questions", "आगे: प्रश्न जोड़ें")}</span>
              <ArrowRight className="h-4 w-4 ml-1.5" />
            </Button>
          </div>
        </Card>
      )}

      {/* STEP 2: QUESTIONS & ANSWERS */}
      {step === 2 && (
        <Card className="p-6 sm:p-8 bg-white border border-[#E2E8F0] rounded-2xl shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-2 border-b border-[#E2E8F0]">
            <div>
              <h2 className="text-lg font-bold text-[#0F2A5C]">
                {t(`Step 2: Questions & Answers (${questions.length} / 30)`, `चरण 2: प्रश्न और उत्तर (${questions.length} / 30)`)}
              </h2>
              <p className="text-xs text-[#64748B]">
                {t(
                  "Add 1 to 30 questions with 4 options and 1 correct answer",
                  "1 से 30 प्रश्न 4 विकल्पों और 1 सही उत्तर के साथ जोड़ें"
                )}
              </p>
            </div>

            <Button
              variant="primary"
              size="sm"
              disabled={questions.length >= 30}
              onClick={openAddQuestionModal}
            >
              <Plus className="h-4 w-4 mr-1.5" />
              <span>{t("Add Question", "प्रश्न जोड़ें")}</span>
            </Button>
          </div>

          {step2Error && (
            <div className="mb-4 flex items-center gap-2 rounded-[10px] bg-red-50 p-3 text-xs text-red-600">
              <AlertCircle className="h-4 w-4" />
              <span>{step2Error}</span>
            </div>
          )}

          {/* Questions list */}
          {questions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E2E8F0] p-12 text-center">
              <p className="text-sm font-semibold text-[#0F2A5C] mb-1">
                {t("No questions added yet", "अभी तक कोई प्रश्न नहीं जोड़ा गया है")}
              </p>
              <p className="text-xs text-[#64748B] mb-4">
                {t("Click the button above to add your first quiz question.", "पहला प्रश्न जोड़ने के लिए ऊपर दिए गए बटन पर क्लिक करें।")}
              </p>
              <Button variant="secondary" size="sm" onClick={openAddQuestionModal}>
                <Plus className="h-4 w-4 mr-1.5" />
                <span>{t("Add First Question", "पहला प्रश्न जोड़ें")}</span>
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {questions.map((q, idx) => (
                <div
                  key={q.id || idx}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all hover:border-[#2563EB]"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#2563EB] text-[10px] font-bold text-white">
                        {idx + 1}
                      </span>
                      <h4 className="text-sm font-bold text-[#0F2A5C]">
                        {q.textEn}
                      </h4>
                    </div>
                    {q.textHi && (
                      <p className="text-xs text-[#64748B] pl-7">{q.textHi}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569] pl-7 pt-1">
                      <span>
                        <strong>{t("Correct Answer:", "सही उत्तर:")}</strong>{" "}
                        {q.options[q.correctIndex]?.textEn || `Option ${q.correctIndex + 1}`}
                      </span>
                      <span>•</span>
                      <span>
                        {q.marks} {t("mark(s)", "अंक")}
                      </span>
                    </div>
                  </div>

                  {/* Actions: Reorder, Preview, Edit, Delete */}
                  <div className="flex items-center gap-1 self-end sm:self-center">
                    <button
                      onClick={() => handleMoveQuestion(idx, "up")}
                      disabled={idx === 0}
                      className="p-1.5 text-[#64748B] hover:text-[#0F2A5C] disabled:opacity-30"
                      title={t("Move Up", "ऊपर ले जाएं")}
                    >
                      <MoveUp className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleMoveQuestion(idx, "down")}
                      disabled={idx === questions.length - 1}
                      className="p-1.5 text-[#64748B] hover:text-[#0F2A5C] disabled:opacity-30"
                      title={t("Move Down", "नीचे ले जाएं")}
                    >
                      <MoveDown className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setPreviewQuestion(q)}
                      className="p-1.5 text-[#2563EB] hover:text-[#1D4ED8]"
                      title={t("Preview", "पूर्वावलोकन")}
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => openEditQuestionModal(idx)}
                      className="p-1.5 text-[#475569] hover:text-[#0F2A5C]"
                      title={t("Edit", "संपादित करें")}
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteQuestion(idx)}
                      className="p-1.5 text-red-500 hover:text-red-700"
                      title={t("Delete", "हटाएं")}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-8 pt-4 border-t border-[#E2E8F0] flex items-center justify-between">
            <Button variant="outline" onClick={() => setStep(1)}>
              <ArrowLeft className="h-4 w-4 mr-1.5" />
              <span>{t("Back to Step 1", "चरण 1 पर वापस")}</span>
            </Button>
            <Button variant="primary" onClick={handleProceedToStep3}>
              <span>{t("Next: Review & Publish", "आगे: समीक्षा और प्रकाशन")}</span>
              <ArrowRight className="h-4 w-4 ml-1.5" />
            </Button>
          </div>
        </Card>
      )}

      {/* STEP 3: REVIEW & PUBLISH */}
      {step === 3 && (
        <div className="space-y-6">
          <Card className="p-6 sm:p-8 bg-white border border-[#E2E8F0] rounded-2xl shadow-sm">
            <h2 className="text-lg font-bold text-[#0F2A5C] mb-6 pb-2 border-b border-[#E2E8F0]">
              {t("Step 3: Review & Publish", "चरण 3: समीक्षा और प्रकाशन")}
            </h2>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Summary Details */}
              <div className="lg:col-span-7 space-y-4">
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3">
                  <h3 className="text-sm font-bold text-[#0F2A5C]">
                    {t("Quiz Overview", "प्रश्नोत्तरी विवरण")}
                  </h3>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-[#64748B] block">{t("Subject", "विषय")}</span>
                      <strong className="text-[#0F2A5C]">{subject}</strong>
                    </div>
                    <div>
                      <span className="text-[#64748B] block">{t("Language", "भाषा")}</span>
                      <strong className="text-[#0F2A5C]">{language}</strong>
                    </div>
                    <div>
                      <span className="text-[#64748B] block">{t("Duration", "अवधि")}</span>
                      <strong className="text-[#0F2A5C]">{durationMinutes} {t("minutes", "मिनट")}</strong>
                    </div>
                    <div>
                      <span className="text-[#64748B] block">{t("Passing Criteria", "उत्तीर्ण मानदंड")}</span>
                      <strong className="text-[#0F2A5C]">{passingPercent}%</strong>
                    </div>
                    <div>
                      <span className="text-[#64748B] block">{t("Total Questions", "कुल प्रश्न")}</span>
                      <strong className="text-[#0F2A5C]">{questions.length}</strong>
                    </div>
                    <div>
                      <span className="text-[#64748B] block">{t("Type", "प्रकार")}</span>
                      <strong className="text-[#0F2A5C]">
                        {isChallenge ? "Challenge Quiz" : "Standard Quiz"}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-[#E2E8F0] p-4 space-y-2">
                  <h4 className="text-xs font-semibold text-[#0F2A5C]">
                    {t("Questions Added", "जोड़े गए प्रश्न")} ({questions.length})
                  </h4>
                  <ul className="text-xs text-[#475569] space-y-1 list-disc pl-4 max-h-48 overflow-y-auto">
                    {questions.map((q, i) => (
                      <li key={i}>{q.textEn}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Live Preview Card */}
              <div className="lg:col-span-5 space-y-2">
                <span className="text-xs font-semibold text-[#64748B] block">
                  {t("Marketplace Card Preview:", "मार्केटप्लेस कार्ड पूर्वावलोकन:")}
                </span>
                <QuizCard
                  quiz={{
                    id: "preview-id",
                    titleEn,
                    titleHi,
                    descriptionEn,
                    descriptionHi,
                    subject,
                    language,
                    durationMinutes,
                    totalQuestions: questions.length,
                    isChallenge,
                    isPartner,
                    startAt,
                    endAt,
                    status: "PUBLISHED",
                  }}
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-8 pt-4 border-t border-[#E2E8F0] flex flex-col sm:flex-row items-center justify-between gap-3">
              <Button variant="outline" onClick={() => setStep(2)}>
                <ArrowLeft className="h-4 w-4 mr-1.5" />
                <span>{t("Back to Questions", "प्रश्नों पर वापस")}</span>
              </Button>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <Button
                  variant="secondary"
                  className="w-full sm:w-auto"
                  disabled={submitting}
                  onClick={() => handleSubmitQuiz("DRAFT")}
                >
                  {submitting ? t("Saving...", "सहेजा जा रहा है...") : t("Save as Unlisted (Draft)", "अनलिस्टेड (ड्राफ्ट) सहेजें")}
                </Button>
                <Button
                  variant="primary"
                  className="w-full sm:w-auto"
                  disabled={submitting}
                  onClick={() => handleSubmitQuiz("PUBLISHED")}
                >
                  {submitting ? t("Publishing...", "प्रकाशित हो रहा है...") : t("Publish Quiz", "प्रश्नोत्तरी प्रकाशित करें")}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* MODAL: ADD / EDIT QUESTION */}
      {isQuestionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl border border-[#E2E8F0] my-8 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] mb-4">
              <h3 className="text-base font-bold text-[#0F2A5C]">
                {editingQuestionIndex !== null
                  ? t("Edit Question", "प्रश्न संपादित करें")
                  : t("Add Question", "प्रश्न जोड़ें")}
              </h3>
              <button
                onClick={() => setIsQuestionModalOpen(false)}
                className="text-[#94A3B8] hover:text-[#0F2A5C]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {modalError && (
              <div className="mb-4 flex items-center gap-2 rounded-[10px] bg-red-50 p-3 text-xs text-red-600">
                <AlertCircle className="h-4 w-4" />
                <span>{modalError}</span>
              </div>
            )}

            <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
              <div>
                <label className="text-xs font-semibold text-[#0F2A5C] mb-1.5 block">
                  {t("Question Text (English) *", "प्रश्न पाठ (अंग्रेज़ी) *")}
                </label>
                <textarea
                  rows={2}
                  value={questionTextEn}
                  onChange={(e) => setQuestionTextEn(e.target.value)}
                  placeholder="e.g. Which continent is known as the Dark Continent?"
                  className="w-full rounded-[10px] border border-[#E2E8F0] p-2.5 text-xs sm:text-sm text-[#0F2A5C] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#0F2A5C] mb-1.5 block">
                  {t("Question Text (Hindi)", "प्रश्न पाठ (हिन्दी)")}
                </label>
                <textarea
                  rows={2}
                  value={questionTextHi}
                  onChange={(e) => setQuestionTextHi(e.target.value)}
                  placeholder="e.g. किस महाद्वीप को अंध महाद्वीप कहा जाता है?"
                  className="w-full rounded-[10px] border border-[#E2E8F0] p-2.5 text-xs sm:text-sm text-[#0F2A5C] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              {/* 4 Options */}
              <div className="space-y-3">
                <label className="text-xs font-semibold text-[#0F2A5C] block">
                  {t("Options & Correct Answer (Select the radio of correct option) *", "विकल्प और सही उत्तर (सही विकल्प का रेडियो चुनें) *")}
                </label>

                {options.map((opt, optIdx) => (
                  <div
                    key={optIdx}
                    className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                  >
                    <input
                      type="radio"
                      name="correctAnswer"
                      checked={correctIndex === optIdx}
                      onChange={() => setCorrectIndex(optIdx)}
                      className="h-4 w-4 text-[#2563EB] focus:ring-[#2563EB]"
                    />
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Input
                        placeholder={`Option ${optIdx + 1} (English) *`}
                        value={opt.textEn}
                        onChange={(e) => {
                          const val = e.target.value;
                          setOptions((prev) => {
                            const next = [...prev];
                            next[optIdx] = { ...next[optIdx], textEn: val };
                            return next;
                          });
                        }}
                        className="h-9 text-xs"
                      />
                      <Input
                        placeholder={`Option ${optIdx + 1} (Hindi)`}
                        value={opt.textHi}
                        onChange={(e) => {
                          const val = e.target.value;
                          setOptions((prev) => {
                            const next = [...prev];
                            next[optIdx] = { ...next[optIdx], textHi: val };
                            return next;
                          });
                        }}
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Marks & Explanation */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-semibold text-[#0F2A5C] mb-1 block">
                    {t("Marks", "अंक")}
                  </label>
                  <Input
                    type="number"
                    min={1}
                    value={marks}
                    onChange={(e) => setMarks(Number(e.target.value))}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-[#0F2A5C] mb-1 block">
                    {t("Explanation", "स्पष्टीकरण")}
                  </label>
                  <Input
                    placeholder="Brief rationale for the correct answer..."
                    value={explanation}
                    onChange={(e) => setExplanation(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#E2E8F0] flex items-center justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsQuestionModalOpen(false)}
              >
                {t("Cancel", "रद्द करें")}
              </Button>
              <Button variant="primary" size="sm" onClick={handleSaveQuestion}>
                {t("Save Question", "प्रश्न सहेजें")}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PREVIEW QUESTION */}
      {previewQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-[#E2E8F0]">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] mb-4">
              <h3 className="text-base font-bold text-[#0F2A5C]">
                {t("Question Preview", "प्रश्न पूर्वावलोकन")}
              </h3>
              <button
                onClick={() => setPreviewQuestion(null)}
                className="text-[#94A3B8] hover:text-[#0F2A5C]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs sm:text-sm">
              <div>
                <p className="font-bold text-[#0F2A5C]">{previewQuestion.textEn}</p>
                {previewQuestion.textHi && (
                  <p className="text-xs text-[#64748B] mt-1">{previewQuestion.textHi}</p>
                )}
              </div>

              <div className="space-y-2">
                {previewQuestion.options.map((opt, i) => (
                  <div
                    key={i}
                    className={`p-3 rounded-lg border ${
                      i === previewQuestion.correctIndex
                        ? "border-[#166534] bg-[#DCFCE7] text-[#166534] font-semibold"
                        : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]"
                    }`}
                  >
                    <span>{opt.textEn}</span>
                    {i === previewQuestion.correctIndex && (
                      <span className="ml-2 text-[10px] uppercase font-bold text-[#166534]">
                        ({t("Correct Answer", "सही उत्तर")})
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {previewQuestion.explanation && (
                <div className="rounded-lg bg-[#EFF6FF] p-3 text-xs text-[#2563EB]">
                  <strong>{t("Explanation:", "स्पष्टीकरण:")} </strong>
                  {previewQuestion.explanation}
                </div>
              )}
            </div>

            <div className="mt-6 pt-3 border-t border-[#E2E8F0] text-right">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setPreviewQuestion(null)}
              >
                {t("Close", "बंद करें")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CreateQuizPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1000px] px-4 py-20 text-center text-[#475569]">
          Loading quiz editor...
        </div>
      }
    >
      <CreateQuizContent />
    </Suspense>
  );
}
