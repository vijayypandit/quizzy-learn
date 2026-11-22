"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BookOpen,
  Award,
  TrendingUp,
  FileQuestion,
  Plus,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { QuizCard, QuizCardData } from "@/components/quiz/quiz-card";
import { useLanguage } from "@/context/language-context";
import { formatQuizDate } from "@/lib/utils/date";

interface DashboardStats {
  createdQuizzesCount: number;
  totalTaken: number;
  avgScore: number;
  certificatesEarned: number;
  myQuizzes: QuizCardData[];
  attemptedQuizzes: QuizCardData[];
  certificates: Array<{
    id: string;
    quizTitle: string;
    certificateCode: string;
    issuedAt: string;
    score: number;
    total: number;
  }>;
}

function DashboardContent() {
  const searchParams = useSearchParams();
  const { t } = useLanguage();

  const initialTab = searchParams.get("tab") || "my-quizzes";
  type DashboardTab = "my-quizzes" | "attempted" | "certificates" | "create-quiz";
  const validTabs: DashboardTab[] = ["my-quizzes", "attempted", "certificates", "create-quiz"];
  const currentTab = validTabs.includes(initialTab as DashboardTab)
    ? (initialTab as DashboardTab)
    : "my-quizzes";

  const [activeTab, setActiveTab] = useState<DashboardTab>(currentTab);

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/stats")
      .then((res) => res.json())
      .then((data) => {
        setStats(data);
      })
      .catch((err) => console.error("Failed to load dashboard data:", err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-[1120px] px-4 sm:px-6 py-8">
      {/* Top Banner / Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2A5C]">
            {t("Creator & Learner Dashboard", "क्रिएटर एवं लर्नर डैशबोर्ड")}
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] mt-1">
            {t(
              "Track your quizzes, learner performance, and verified achievements",
              "अपनी प्रश्नोत्तरी, प्रदर्शन और सत्यापित प्रमाणपत्रों को ट्रैक करें"
            )}
          </p>
        </div>

        <Link href="/create-quiz">
          <Button variant="primary" className="flex items-center gap-1.5 shadow-sm">
            <Plus className="h-4 w-4" />
            <span>{t("Create New Quiz", "नई प्रश्नोत्तरी बनाएं")}</span>
          </Button>
        </Link>
      </div>

      {/* Stats Row (4 Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {/* Total Taken */}
        <Card className="p-5 border border-[#E2E8F0] bg-white rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#64748B]">
              {t("Total Taken", "कुल दिए गए")}
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
              <BookOpen className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-[#0F2A5C]">
            {loading ? "..." : stats?.totalTaken || 0}
          </p>
          <span className="text-[11px] text-[#166534] font-medium">
            +3 {t("this week", "इस सप्ताह")}
          </span>
        </Card>

        {/* Avg Score */}
        <Card className="p-5 border border-[#E2E8F0] bg-white rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#64748B]">
              {t("Avg Score", "औसत स्कोर")}
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-[#0F2A5C]">
            {loading ? "..." : `${stats?.avgScore || 0}%`}
          </p>
          <span className="text-[11px] text-[#2563EB] font-medium">
            {t("Passing benchmark", "उत्तीर्ण बेंचमार्क")}: 50%
          </span>
        </Card>

        {/* Certificates Earned */}
        <Card className="p-5 border border-[#E2E8F0] bg-white rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#64748B]">
              {t("Certificates Earned", "प्राप्त प्रमाणपत्र")}
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
              <Award className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-[#0F2A5C]">
            {loading ? "..." : stats?.certificatesEarned || 0}
          </p>
          <span className="text-[11px] text-[#166534] font-medium">
            {t("Verified credentials", "सत्यापित क्रेडेंशियल")}
          </span>
        </Card>

        {/* Created Quizzes */}
        <Card className="p-5 border border-[#E2E8F0] bg-white rounded-2xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#64748B]">
              {t("Created Quizzes", "निर्मित क्विज़")}
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
              <FileQuestion className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-[#0F2A5C]">
            {loading ? "..." : stats?.createdQuizzesCount || 0}
          </p>
          <span className="text-[11px] text-[#2563EB] font-medium">
            {t("Active creator", "सक्रिय क्रिएटर")}
          </span>
        </Card>
      </div>

      {/* Tabs Row: My Quizzes | Attempted | Certificates | Create Quiz */}
      <div className="flex items-center gap-2 border-b border-[#E2E8F0] mb-8 overflow-x-auto pb-1 scrollbar-none">
        {[
          { id: "my-quizzes" as const, label: t("My Quizzes", "मेरी प्रश्नोत्तरी"), count: stats?.myQuizzes?.length },
          { id: "attempted" as const, label: t("Attempted", "प्रयास किए गए"), count: stats?.attemptedQuizzes?.length },
          { id: "certificates" as const, label: t("Certificates", "प्रमाणपत्र"), count: stats?.certificates?.length },
          { id: "create-quiz" as const, label: t("Create Quiz", "क्विज़ बनाएं") },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
              activeTab === tab.id
                ? "border-[#2563EB] text-[#2563EB]"
                : "border-transparent text-[#64748B] hover:text-[#0F2A5C]"
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] ${
                  activeTab === tab.id
                    ? "bg-[#EFF6FF] text-[#2563EB]"
                    : "bg-[#F1F5F9] text-[#64748B]"
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB CONTENT: MY QUIZZES */}
      {activeTab === "my-quizzes" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0F2A5C]">
              {t("Quizzes You Created", "आपके द्वारा बनाई गई प्रश्नोत्तरी")}
            </h2>
            <Link href="/create-quiz">
              <Button variant="secondary" size="sm">
                <Plus className="h-4 w-4 mr-1" />
                <span>{t("New Quiz", "नया क्विज़")}</span>
              </Button>
            </Link>
          </div>

          {loading ? (
            <div className="py-16 text-center text-sm text-[#64748B]">
              Loading quizzes...
            </div>
          ) : stats?.myQuizzes && stats.myQuizzes.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {stats.myQuizzes.map((quiz) => (
                <QuizCard key={quiz.id} quiz={quiz} />
              ))}
            </div>
          ) : (
            <Card className="p-12 text-center border-dashed border-[#E2E8F0]">
              <p className="text-sm font-semibold text-[#0F2A5C] mb-2">
                {t("You haven't created any quizzes yet", "आपने अभी तक कोई क्विज़ नहीं बनाया है")}
              </p>
              <Link href="/create-quiz">
                <Button variant="primary" size="sm">
                  {t("Build your first quiz", "अपनी पहली प्रश्नोत्तरी बनाएं")}
                </Button>
              </Link>
            </Card>
          )}
        </div>
      )}

      {/* TAB CONTENT: ATTEMPTED */}
      {activeTab === "attempted" && (
        <div className="space-y-6">
          <h2 className="text-lg font-bold text-[#0F2A5C]">
            {t("Your Quiz Attempts", "आपके क्विज़ प्रयास")}
          </h2>

          {loading ? (
            <div className="py-16 text-center text-sm text-[#64748B]">
              Loading attempts...
            </div>
          ) : stats?.attemptedQuizzes && stats.attemptedQuizzes.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {stats.attemptedQuizzes.map((quiz) => (
                <QuizCard key={quiz.id} quiz={quiz} />
              ))}
            </div>
          ) : (
            <Card className="p-12 text-center border-dashed border-[#E2E8F0]">
              <p className="text-sm font-semibold text-[#0F2A5C] mb-2">
                {t("No quiz attempts yet", "अभी तक कोई प्रयास नहीं")}
              </p>
              <Link href="/marketplace">
                <Button variant="primary" size="sm">
                  {t("Explore Marketplace", "मार्केटप्लेस देखें")}
                </Button>
              </Link>
            </Card>
          )}
        </div>
      )}

      {/* TAB CONTENT: CERTIFICATES */}
      {activeTab === "certificates" && (
        <div className="space-y-6">
          <h2 className="text-lg font-bold text-[#0F2A5C]">
            {t("Earned Certificates", "प्राप्त प्रमाणपत्र")}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {stats?.certificates?.map((cert) => (
              <Card
                key={cert.id}
                className="p-6 bg-white border border-[#E2E8F0] rounded-2xl shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#166534]">
                      <Award className="h-5 w-5" />
                    </span>
                    <span className="text-[11px] font-mono font-bold text-[#2563EB] bg-[#EFF6FF] px-2 py-0.5 rounded">
                      {cert.certificateCode}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-[#0F2A5C] mb-2 leading-snug">
                    {cert.quizTitle}
                  </h3>

                  <div className="space-y-1 text-xs text-[#64748B] mb-4">
                    <p>
                      <strong>{t("Score:", "स्कोर:")} </strong>
                      {cert.score} / {cert.total} (
                      {Math.round((cert.score / cert.total) * 100)}%)
                    </p>
                    <p>
                      <strong>{t("Issued:", "जारी किया गया:")} </strong>
                      {formatQuizDate(cert.issuedAt)}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E2E8F0]">
                  <Link
                    href={`/verify/${cert.certificateCode}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    <span>{t("Verify Credential", "प्रमाणपत्र सत्यापित करें")}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* TAB CONTENT: CREATE QUIZ CTA */}
      {activeTab === "create-quiz" && (
        <Card className="p-8 sm:p-12 text-center bg-white border border-[#E2E8F0] rounded-2xl shadow-sm max-w-xl mx-auto space-y-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#2563EB] mx-auto">
            <Plus className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-bold text-[#0F2A5C]">
            {t("Ready to build a new quiz?", "क्या आप नई प्रश्नोत्तरी बनाने के लिए तैयार हैं?")}
          </h2>
          <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
            {t(
              "Create timed tests with bilingual questions, customizable marks, explanations, and instant certificate issuance for learners.",
              "शिक्षार्थियों के लिए द्विभाषी प्रश्नों, अनुकूलन योग्य अंकों और त्वरित प्रमाणपत्र के साथ समयबद्ध परीक्षण बनाएं।"
            )}
          </p>
          <div className="pt-2">
            <Link href="/create-quiz">
              <Button variant="primary" size="lg">
                {t("Open Quiz Builder", "क्विज़ बिल्डर खोलें")}
              </Button>
            </Link>
          </div>
        </Card>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 py-20 text-center text-[#475569]">
          Loading dashboard...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
