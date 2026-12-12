"use client";

import { useState, useEffect, useMemo, useRef, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Filter,
  LayoutGrid,
  List,
  Sparkles,
  BookOpen,
  Award,
  ShieldCheck,
  Compass,
  GraduationCap,
  Layers,
} from "lucide-react";
import { QuizCard, QuizRowItem, QuizCardData } from "@/components/quiz/quiz-card";
import { getQuizStatus } from "@/lib/utils/date";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useLanguage } from "@/context/language-context";
import { logger } from "@/lib/logger";

const SPECIAL_CATEGORIES = ["Open now", "Upcoming", "Rewards"] as const;

// Defined competitive exam tracks for Nepal Lok Sewa & NTC Level 7 preparation
const EXAM_TRACKS = [
  {
    id: "nepal-loksewa-gk",
    titleEn: "Nepal Lok Sewa & Governance Track",
    titleHi: "नेपाल लोकसेवा र शासन प्रणाली ट्र्याक",
    descriptionEn: "Nepal Geography, History & Heritage, Constitution of Nepal (2072), Civil Service Act 2049, Procurement, and Public Policy.",
    descriptionHi: "नेपालको भूगोल, इतिहास, संविधान २०७२, निजामती सेवा ऐन र सार्वजनिक व्यवस्थापन।",
    subjects: ["General Knowledge of Nepal", "History of Nepal", "Polity", "Public Service (Loksewa)"],
    icon: Compass,
    accent: "from-blue-600 to-indigo-600",
  },
  {
    id: "ntc-technical-mcq",
    titleEn: "NTC & Lok Sewa Technical Engineering Track",
    titleHi: "NTC र लोकसेवा प्राविधिक (Technical) ट्र्याक",
    descriptionEn: "Computer Fundamentals, Data Structures & Algorithms, System Analysis (JAD/SDLC), OS, DBMS, Telecom/5G, and Engineering Math.",
    descriptionHi: "कम्प्युटर आधारभूत, DSA, SAD, अपरेटिङ सिस्टम, DBMS, टेलिकम र इन्जिनियरिङ गणित।",
    subjects: ["Technical MCQ", "Mathematics", "Computer Science"],
    icon: BookOpen,
    accent: "from-emerald-600 to-teal-600",
  },
  {
    id: "loksewa-reasoning-ca",
    titleEn: "Lok Sewa Paper I, Aptitude & Current Affairs",
    titleHi: "लोकसेवा प्रथम पत्र, बौद्धिक परीक्षण र समसामयिकी",
    descriptionEn: "Full Paper I Mocks, Logical/Numerical/Spatial Reasoning, Economy & 16th Plan, International Organizations (UN/SAARC/BIMSTEC), and Current Affairs.",
    descriptionHi: "प्रथम पत्र नमुना सेट, तार्किक/संख्यात्मक परीक्षण, अर्थतन्त्र, १६औँ योजना र समसामयिकी।",
    subjects: ["Loksewa GK", "Current Affairs", "General Knowledge", "GK"],
    icon: Sparkles,
    accent: "from-orange-500 to-amber-600",
  },
];

function MarketplaceContent() {
  const searchParams = useSearchParams();
  const { t, language } = useLanguage();

  const [allQuizzes, setAllQuizzes] = useState<QuizCardData[]>([]);
  const [loading, setLoading] = useState(true);

  // View state: "tracks" (curated tracks) | "grid" (subject cards) | "table" (compact syllabus list)
  const [viewMode, setViewMode] = useState<"tracks" | "grid" | "table">("tracks");

  // Filters state
  const [searchTerm, setSearchTerm] = useState(searchParams.get("search") || "");
  const [selectedSubject, setSelectedSubject] = useState(searchParams.get("subject") || "All");
  const [selectedLanguage, setSelectedLanguage] = useState<"ALL" | "EN" | "HI" | "BOTH">("ALL");
  const [sortBy, setSortBy] = useState<"newest" | "oldest">("newest");
  const [partnerOnly, setPartnerOnly] = useState(searchParams.get("partner") === "true");

  // Fetch published approved quizzes once (or when sort order changes); filter client-side for instant, consistent counts & cards
  useEffect(() => {
    let active = true;
    async function fetchQuizzes() {
      setLoading(true);
      try {
        const res = await fetch(`/api/quizzes?sort=${sortBy}`);
        if (res.ok && active) {
          const data = await res.json();
          setAllQuizzes(data.quizzes || []);
        }
      } catch (err) {
        logger.traceError("MarketplacePage:FetchQuizzes", "Failed to fetch quizzes", err);
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchQuizzes();
    return () => {
      active = false;
    };
  }, [sortBy]);

  // Apply search, language, and partner filters first so category pills & counts reflect available quizzes
  const baseFilteredQuizzes = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return allQuizzes.filter((q) => {
      if (partnerOnly && !(q.isPartner || Boolean(q.orgId) || Boolean(q.organizationName))) {
        return false;
      }
      if (selectedLanguage !== "ALL") {
        if (selectedLanguage === "HI" && q.language !== "HI" && q.language !== "BOTH") return false;
        if (selectedLanguage === "EN" && q.language !== "EN" && q.language !== "BOTH") return false;
        if (selectedLanguage === "BOTH" && q.language !== "BOTH") return false;
      }
      if (query) {
        const haystack = [
          q.titleEn,
          q.titleHi || "",
          q.descriptionEn,
          q.descriptionHi || "",
          q.subject,
          q.organizationName || "",
          q.creatorName || "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [allQuizzes, searchTerm, selectedLanguage, partnerOnly]);

  const { counts, availableCategories } = useMemo(() => {
    const map: Record<string, number> = {
      All: baseFilteredQuizzes.length,
      "Open now": baseFilteredQuizzes.filter((q) => getQuizStatus(q.startAt, q.endAt) === "open").length,
      Upcoming: baseFilteredQuizzes.filter((q) => getQuizStatus(q.startAt, q.endAt) === "upcoming").length,
      Rewards: baseFilteredQuizzes.filter((q) => q.isChallenge).length,
    };

    const subjectLabels = new Map<string, string>();
    baseFilteredQuizzes.forEach((q) => {
      const trimmed = q.subject.trim();
      if (!trimmed) return;
      const key = trimmed.toLowerCase();
      if (!subjectLabels.has(key)) {
        subjectLabels.set(key, trimmed);
      }
      const canonical = subjectLabels.get(key)!;
      map[canonical] = (map[canonical] || 0) + 1;
    });

    const sortedSubjects = Array.from(subjectLabels.values()).sort((a, b) =>
      a.localeCompare(b)
    );

    const categories: string[] = ["All"];
    SPECIAL_CATEGORIES.forEach((cat) => {
      if ((map[cat] || 0) > 0) categories.push(cat);
    });
    sortedSubjects.forEach((subj) => {
      if ((map[subj] || 0) > 0) categories.push(subj);
    });

    return { counts: map, availableCategories: categories };
  }, [baseFilteredQuizzes]);

  const quizzes = useMemo(() => {
    if (selectedSubject === "All") return baseFilteredQuizzes;
    if (selectedSubject === "Open now") {
      return baseFilteredQuizzes.filter((q) => getQuizStatus(q.startAt, q.endAt) === "open");
    }
    if (selectedSubject === "Upcoming") {
      return baseFilteredQuizzes.filter((q) => getQuizStatus(q.startAt, q.endAt) === "upcoming");
    }
    if (selectedSubject === "Rewards") {
      return baseFilteredQuizzes.filter((q) => q.isChallenge);
    }
    const target = selectedSubject.trim().toLowerCase();
    return baseFilteredQuizzes.filter((q) => q.subject.trim().toLowerCase() === target);
  }, [baseFilteredQuizzes, selectedSubject]);

  // Group filtered quizzes by Subject
  const groupedQuizzes = useMemo(() => {
    const groups: Record<string, QuizCardData[]> = {};

    quizzes.forEach((quiz) => {
      const groupKey = quiz.subject.trim();
      if (!groups[groupKey]) {
        groups[groupKey] = [];
      }
      groups[groupKey].push(quiz);
    });

    return groups;
  }, [quizzes]);

  return (
    <div className="mx-auto max-w-[1120px] px-4 sm:px-6 py-8">
      {/* Top Banner / Hero */}
      <div className="mb-8 rounded-2xl bg-white dark:bg-[#121215] border border-[#E2E8F0] dark:border-[#27272A] p-6 sm:p-8 shadow-sm transition-all duration-300">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#475569] dark:text-[#A1A1AA] hover:text-[#2563EB] dark:hover:text-[#FAFAFA] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t("Back to Home", "मुख्य पृष्ठ पर वापस")}</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              {allQuizzes.length} {t("Active Test Series", "सक्रिय टेस्ट सीरीज़")}
            </span>
          </div>
        </div>

        <div className="max-w-3xl">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F2A5C] dark:text-[#FAFAFA] tracking-tight mb-2">
            {t("Professional Quiz & Assessment Marketplace", "व्यावसायिक क्विज़ एवं मूल्यांकन मार्केटप्लेस")}
          </h1>
          <p className="text-sm sm:text-base text-[#475569] dark:text-[#A1A1AA] leading-relaxed">
            {t(
              "Structured examination tracks and comprehensive test series designed for students, civil service candidates, and competitive exam aspirants. Test knowledge, measure cutoff readiness, and earn verified credentials.",
              "छात्रों और प्रतियोगी परीक्षा अभ्यर्थियों के लिए तैयार किए गए सुव्यवस्थित टेस्ट सीरीज़। अपने ज्ञान का परीक्षण करें और सत्यापित प्रमाणपत्र प्राप्त करें।"
            )}
          </p>
        </div>

        {/* Quick Portal Metrics Row for Students */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 border-t border-[#E2E8F0] dark:border-[#27272A]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-[#2563EB]">
              <GraduationCap className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs text-[#64748B] dark:text-[#71717A] font-medium">{t("Curriculum Tests", "पाठ्यक्रम टेस्ट")}</p>
              <p className="text-sm font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">{allQuizzes.length} {t("Modules", "मॉड्यूल")}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs text-[#64748B] dark:text-[#71717A] font-medium">{t("Total Question Bank", "कुल प्रश्न बैंक")}</p>
              <p className="text-sm font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">260+ {t("Verified MCQs", "सत्यापित प्रश्न")}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600">
              <Award className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs text-[#64748B] dark:text-[#71717A] font-medium">{t("Certificate Ready", "प्रमाणपत्र उपलब्ध")}</p>
              <p className="text-sm font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">100% {t("Tests Eligible", "सभी टेस्ट")}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs text-[#64748B] dark:text-[#71717A] font-medium">{t("Partner Standard", "पार्टनर मानक")}</p>
              <p className="text-sm font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">Vijay Classes</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Box: "Find a quiz" */}
      <Card className="mb-8 p-5 sm:p-6 bg-white dark:bg-[#121215] border border-[#E2E8F0] dark:border-[#27272A] shadow-sm transition-all duration-300">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 pb-3 border-b border-[#E2E8F0] dark:border-[#27272A]">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-[#2563EB] dark:text-blue-400" />
            <h2 className="text-base font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
              {t("Filter & Organize Assessments", "प्रश्नोत्तरी खोजें एवं व्यवस्थित करें")}
            </h2>
          </div>

          {/* View Mode Toggle Buttons */}
          <div className="inline-flex items-center p-1 rounded-xl bg-[#F1F5F9] dark:bg-[#18181C] border border-[#E2E8F0] dark:border-[#27272A]">
            <button
              id="marketplace-view-tracks"
              name="viewModeTracks"
              type="button"
              onClick={() => setViewMode("tracks")}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                viewMode === "tracks"
                  ? "bg-white dark:bg-[#27272A] text-[#2563EB] dark:text-white shadow-xs"
                  : "text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F2A5C] dark:hover:text-white"
              }`}
              title="View by Curated Exam Tracks"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{t("Exam Tracks", "परीक्षा ट्र्याक")}</span>
            </button>
            <button
              id="marketplace-view-grid"
              name="viewModeGrid"
              type="button"
              onClick={() => setViewMode("grid")}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                viewMode === "grid"
                  ? "bg-white dark:bg-[#27272A] text-[#2563EB] dark:text-white shadow-xs"
                  : "text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F2A5C] dark:hover:text-white"
              }`}
              title="View as Grid Cards"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>{t("Card Grid", "कार्ड ग्रिड")}</span>
            </button>
            <button
              id="marketplace-view-table"
              name="viewModeTable"
              type="button"
              onClick={() => setViewMode("table")}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                viewMode === "table"
                  ? "bg-white dark:bg-[#27272A] text-[#2563EB] dark:text-white shadow-xs"
                  : "text-[#64748B] dark:text-[#A1A1AA] hover:text-[#0F2A5C] dark:hover:text-white"
              }`}
              title="View as Compact Syllabus Table"
            >
              <List className="h-3.5 w-3.5" />
              <span>{t("Syllabus List", "पाठ्यक्रम सूची")}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#94A3B8]" />
            <Input
              id="marketplace-search"
              name="search"
              type="text"
              maxLength={120}
              placeholder={t("Search title, description, or subject", "शीर्षक, विवरण वा विषय खोज्नुहोस्")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 text-xs sm:text-sm bg-white dark:bg-[#18181B] dark:border-[#27272A] dark:text-[#FAFAFA]"
            />
          </div>

          {/* Subject Dropdown */}
          <div>
            <select
              id="marketplace-subject"
              name="subject"
              aria-label="Filter by subject"
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full h-10 px-3 rounded-[10px] border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#18181B] text-xs sm:text-sm text-[#0F2A5C] dark:text-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              <option value="All">{t("All Subjects", "सबै विषयहरू")}</option>
              {availableCategories
                .filter((s) => s !== "All")
                .map((subj) => (
                  <option key={subj} value={subj}>
                    {subj} ({counts[subj] || 0})
                  </option>
                ))}
            </select>
          </div>

          {/* Sort Dropdown */}
          <div>
            <select
              id="marketplace-sort"
              name="sortBy"
              aria-label="Sort quizzes"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "newest" | "oldest")}
              className="w-full h-10 px-3 rounded-[10px] border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#18181B] text-xs sm:text-sm text-[#0F2A5C] dark:text-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              <option value="newest">{t("Publish date (newest)", "प्रकाशन तिथि (नवीनतम)")}</option>
              <option value="oldest">{t("Publish date (oldest)", "प्रकाशन तिथि (सबसे पुराना)")}</option>
            </select>
          </div>
        </div>

        {/* Language Filter Pills & Partner Checkbox */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-[#F1F5F9] dark:border-[#1E1E24]">
          {/* Language Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#475569] dark:text-[#A1A1AA] mr-1">
              {t("Language:", "भाषा:")}
            </span>
            {[
              { id: "ALL" as const, label: t("All languages", "सबै भाषाहरू") },
              { id: "EN" as const, label: t("English", "अंग्रेजी") },
              { id: "HI" as const, label: t("Nepali (नेपाली)", "नेपाली") },
              { id: "BOTH" as const, label: t("English & Nepali", "अंग्रेजी र नेपाली") },
            ].map((lang) => (
              <button
                key={lang.id}
                id={`marketplace-lang-${lang.id.toLowerCase()}`}
                name="languageFilter"
                type="button"
                onClick={() => setSelectedLanguage(lang.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                  selectedLanguage === lang.id
                    ? "bg-[#2563EB] text-white shadow-xs"
                    : "bg-[#EFF6FF] dark:bg-[#18181B] text-[#2563EB] dark:text-blue-400 hover:bg-[#DBEAFE] dark:hover:bg-[#27272A]"
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>

          {/* Partner Only Checkbox */}
          <label
            className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#0F2A5C] dark:text-[#FAFAFA]"
            title={t(
              "Filter quizzes published by verified partner institutes & organizations",
              "सत्यापित पार्टनर संस्थानों और संगठनों द्वारा प्रकाशित प्रश्नोत्तरी फ़िल्टर करें"
            )}
          >
            <input
              id="marketplace-partner-only"
              name="partnerOnly"
              type="checkbox"
              checked={partnerOnly}
              onChange={(e) => setPartnerOnly(e.target.checked)}
              className="rounded border-[#E2E8F0] dark:border-[#27272A] text-[#2563EB] focus:ring-[#2563EB] h-4 w-4"
            />
            <span>{t("Partner quizzes only", "केवल पार्टनर क्विज़")}</span>
          </label>
        </div>
      </Card>

      {/* Subject Tabs with Counts (only available categories) */}
      <div className="mb-8 overflow-x-auto pb-2 scrollbar-none">
        <div className="flex items-center gap-2 min-w-max">
          {availableCategories.map((subj) => {
            const count = counts[subj] || 0;
            const isSelected = selectedSubject.toLowerCase() === subj.toLowerCase();

            return (
              <button
                key={subj}
                id={`marketplace-cat-${subj.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                name="categoryTab"
                type="button"
                onClick={() => setSelectedSubject(subj)}
                className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                  isSelected
                    ? "bg-[#2563EB] text-white shadow-sm"
                    : "bg-white dark:bg-[#18181B] text-[#475569] dark:text-[#A1A1AA] border border-[#E2E8F0] dark:border-[#27272A] hover:bg-[#F8FAFC] dark:hover:bg-[#27272A]"
                }`}
              >
                <span>{subj === "All" ? t("All quizzes", "सभी प्रश्नोत्तरी") : subj}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                    isSelected ? "bg-white/20 text-white font-bold" : "bg-[#EFF6FF] dark:bg-[#27272A] text-[#2563EB] dark:text-blue-400 font-bold"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="py-20 text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-[#2563EB] border-r-transparent"></div>
          <p className="mt-3 text-sm text-[#475569] dark:text-[#A1A1AA] font-medium">{t("Loading quizzes...", "प्रश्नोत्तरी लोड हो रही है...")}</p>
        </div>
      )}

      {/* Empty State */}
      {!loading && quizzes.length === 0 && (
        <div className="rounded-2xl border border-dashed border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#121215] p-12 text-center">
          <p className="text-base font-bold text-[#0F2A5C] dark:text-[#FAFAFA] mb-1">
            {t("No quizzes found", "कोई प्रश्नोत्तरी नहीं मिली")}
          </p>
          <p className="text-sm text-[#475569] dark:text-[#A1A1AA] mb-4">
            {t(
              "Try adjusting your search query, filters, or language selection.",
              "कृपया अपनी खोज या फ़िल्टर बदलकर पुनः प्रयास करें।"
            )}
          </p>
          <button
            onClick={() => {
              setSearchTerm("");
              setSelectedSubject("All");
              setSelectedLanguage("ALL");
              setPartnerOnly(false);
            }}
            className="text-xs font-bold text-[#2563EB] dark:text-blue-400 hover:underline"
          >
            {t("Reset all filters", "सभी फ़िल्टर रीसेट करें")}
          </button>
        </div>
      )}

      {/* 1. VIEW MODE: CURATED EXAM TRACKS (Structured for Professional Students) */}
      {!loading && quizzes.length > 0 && viewMode === "tracks" && (
        <div className="space-y-12">
          {EXAM_TRACKS.map((track) => {
            const trackQuizzes = quizzes.filter((q) => track.subjects.includes(q.subject));
            if (trackQuizzes.length === 0) return null;
            const TrackIcon = track.icon;

            return (
              <div key={track.id} className="rounded-2xl border border-[#E2E8F0] dark:border-[#27272A] bg-[#FAFBFD] dark:bg-[#141418] p-5 sm:p-7 space-y-6 shadow-sm transition-all duration-300">
                {/* Track Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0] dark:border-[#27272A]">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 shrink-0 mt-0.5">
                      <TrackIcon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg sm:text-xl font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
                          {language === "hi" ? track.titleHi : track.titleEn}
                        </h2>
                        <span className="rounded-full bg-blue-100 dark:bg-blue-950/40 text-[#2563EB] dark:text-blue-300 font-bold px-2 py-0.5 text-xs">
                          {trackQuizzes.length} {t("Tests", "टेस्ट")}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#475569] dark:text-[#A1A1AA] mt-1 max-w-2xl leading-relaxed">
                        {language === "hi" ? track.descriptionHi : track.descriptionEn}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Track Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {trackQuizzes.map((quiz) => (
                    <QuizCard key={quiz.id} quiz={quiz} />
                  ))}
                </div>
              </div>
            );
          })}

          {/* Any quizzes not belonging to the 3 main tracks (e.g. standalone or general) */}
          {(() => {
            const mainTrackSubjects = new Set(EXAM_TRACKS.flatMap((t) => t.subjects));
            const otherQuizzes = quizzes.filter((q) => !mainTrackSubjects.has(q.subject));
            if (otherQuizzes.length === 0) return null;

            return (
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#27272A] bg-[#FAFBFD] dark:bg-[#141418] p-5 sm:p-7 space-y-6 shadow-sm transition-all duration-300">
                <div className="flex items-center gap-2 pb-4 border-b border-[#E2E8F0] dark:border-[#27272A]">
                  <h2 className="text-lg sm:text-xl font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
                    {t("Special & Additional Competitions", "विशेष एवं अतिरिक्त प्रतियोगिताएं")}
                  </h2>
                  <span className="rounded-full bg-blue-100 dark:bg-blue-950/40 text-[#2563EB] dark:text-blue-300 font-bold px-2 py-0.5 text-xs">
                    {otherQuizzes.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {otherQuizzes.map((quiz) => (
                    <QuizCard key={quiz.id} quiz={quiz} />
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* 2. VIEW MODE: SUBJECT GROUPED CAROUSEL / GRID (Standard View) */}
      {!loading && quizzes.length > 0 && viewMode === "grid" && (
        <div className="space-y-12">
          {Object.entries(groupedQuizzes).map(([subjectName, subjectQuizzes]) => (
            <SubjectGroupSection
              key={subjectName}
              subject={subjectName}
              quizzes={subjectQuizzes}
            />
          ))}
        </div>
      )}

      {/* 3. VIEW MODE: COMPACT SYLLABUS LIST VIEW (Matrix Table for serious students) */}
      {!loading && quizzes.length > 0 && viewMode === "table" && (
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#121215] p-5 sm:p-6 space-y-3 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#27272A]">
            <div>
              <h3 className="text-base font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
                {t("Comprehensive Syllabus & Test Schedule", "व्यापक पाठ्यक्रम एवं परीक्षा सारणी")}
              </h3>
              <p className="text-xs text-[#64748B] dark:text-[#A1A1AA]">
                {t("Rapid scan and direct test initiation across all modules.", "सभी मॉड्यूलों का त्वरित अवलोकन और सीधा टेस्ट प्रारंभ करें।")}
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/40 text-[#2563EB] dark:text-blue-400 border border-blue-200 dark:border-blue-800">
              {quizzes.length} {t("Total Tests", "कुल टेस्ट")}
            </span>
          </div>

          <div className="space-y-3 pt-2">
            {quizzes.map((quiz) => (
              <QuizRowItem key={quiz.id} quiz={quiz} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface SubjectGroupProps {
  subject: string;
  quizzes: QuizCardData[];
}

function SubjectGroupSection({ subject, quizzes }: SubjectGroupProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    if (containerRef.current) {
      const scrollAmount = 360;
      containerRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  return (
    <section className="space-y-4">
      {/* Subject Header with Navigation Arrows */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">{subject}</h2>
          <span className="rounded-full bg-[#EFF6FF] dark:bg-[#18181B] text-[#2563EB] dark:text-blue-400 border border-transparent dark:border-[#27272A] px-2.5 py-0.5 text-xs font-semibold">
            {quizzes.length}
          </span>
        </div>

        {/* < > Carousel Controls */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => scroll("left")}
            aria-label="Scroll left"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#18181B] text-[#475569] dark:text-[#A1A1AA] hover:bg-[#F8FAFC] dark:hover:bg-[#27272A] hover:text-[#0F2A5C] dark:hover:text-white transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => scroll("right")}
            aria-label="Scroll right"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#18181B] text-[#475569] dark:text-[#A1A1AA] hover:bg-[#F8FAFC] dark:hover:bg-[#27272A] hover:text-[#0F2A5C] dark:hover:text-white transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Grid: 3 cols on desktop, 1 col on mobile, scrollable on overflow */}
      <div
        ref={containerRef}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {quizzes.map((quiz) => (
          <QuizCard key={quiz.id} quiz={quiz} />
        ))}
      </div>
    </section>
  );
}

export default function MarketplacePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 py-20 text-center text-[#475569]">
          Loading marketplace...
        </div>
      }
    >
      <MarketplaceContent />
    </Suspense>
  );
}
