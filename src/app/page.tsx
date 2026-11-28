"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Compass,
  Sparkles,
  Building2,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Star,
  MessageSquarePlus,
  X,
  Award,
  Flame,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useLanguage } from "@/context/language-context";
import { useToast } from "@/context/toast-context";
import { formatQuizDate } from "@/lib/utils/date";
import { AnimatedQuizCard } from "@/components/home/animated-quiz-card";
import { SEED_FEEDBACKS } from "@/lib/data/seed-data";

interface FeedbackItem {
  id: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface PartnerItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  status: string;
}

export default function HomePage() {
  const { t } = useLanguage();
  const { toast } = useToast();

  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>(SEED_FEEDBACKS);
  const [partners, setPartners] = useState<PartnerItem[]>([]);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [userComment, setUserComment] = useState("");
  const [userRating, setUserRating] = useState(5);
  const [userCategory, setUserCategory] = useState("suggestion");
  const [userEmail, setUserEmail] = useState("");
  const [publicConsent, setPublicConsent] = useState(true);
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [isCarouselHovered, setIsCarouselHovered] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);

  const carouselRef = useRef<HTMLDivElement>(null);

  // Fetch feedbacks & partners from API
  useEffect(() => {
    fetch("/api/feedbacks")
      .then((res) => res.json())
      .then((data) => {
        if (data.feedbacks && data.feedbacks.length > 0) {
          setFeedbacks(data.feedbacks);
        }
      })
      .catch((err) => console.error("Error loading feedbacks:", err));

    fetch("/api/partners")
      .then((res) => res.json())
      .then((data) => {
        if (data.organizations) {
          setPartners(data.organizations);
        }
      })
      .catch((err) => console.error("Error loading partners:", err));
  }, []);

  // Automatic Smooth Slider for Feedback Cards (pauses on hover)
  useEffect(() => {
    if (isCarouselHovered || feedbacks.length === 0) return;

    const interval = setInterval(() => {
      if (carouselRef.current) {
        const { scrollLeft, scrollWidth, clientWidth } = carouselRef.current;
        // If reached end, smooth scroll back to start
        if (scrollLeft + clientWidth >= scrollWidth - 24) {
          carouselRef.current.scrollTo({ left: 0, behavior: "smooth" });
          setActiveSlide(0);
        } else {
          const nextIndex = Math.min(
            feedbacks.length - 1,
            Math.floor((scrollLeft + 360) / 360)
          );
          carouselRef.current.scrollBy({ left: 360, behavior: "smooth" });
          setActiveSlide(nextIndex);
        }
      }
    }, 3200);

    return () => clearInterval(interval);
  }, [isCarouselHovered, feedbacks.length]);

  const handleCarouselScroll = () => {
    if (carouselRef.current) {
      const { scrollLeft } = carouselRef.current;
      const idx = Math.round(scrollLeft / 360);
      setActiveSlide(Math.min(feedbacks.length - 1, Math.max(0, idx)));
    }
  };

  const scrollCarousel = (direction: "left" | "right") => {
    if (carouselRef.current) {
      const scrollAmount = 360;
      carouselRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  const scrollToSlide = (index: number) => {
    if (carouselRef.current) {
      carouselRef.current.scrollTo({
        left: index * 360,
        behavior: "smooth",
      });
      setActiveSlide(index);
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userComment.trim()) return;

    setSubmittingFeedback(true);
    try {
      const res = await fetch("/api/feedbacks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          comment: userComment,
          rating: userRating,
          category: userCategory,
          email: userEmail,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.feedback) {
          setFeedbacks((prev) => [data.feedback, ...prev]);
        }
        toast(t("Thank you for your valuable feedback!", "आपकी बहुमूल्य प्रतिक्रिया के लिए धन्यवाद!"));
        setUserComment("");
        setUserEmail("");
        setFeedbackModalOpen(false);
      } else {
        const errData = await res.json().catch(() => ({}));
        toast(errData.error || t("Please sign in to submit feedback.", "प्रतिक्रिया देने के लिए साइन इन करें।"), "error");
      }
    } catch {
      toast(t("Failed to submit feedback", "प्रतिक्रिया सबमिट करने में विफल"), "error");
    } finally {
      setSubmittingFeedback(false);
    }
  };

  return (
    <div className="relative pb-24 bg-white dark:bg-[#09090B] text-[#0F2A5C] dark:text-[#FAFAFA] transition-colors duration-300">
      {/* 1. HERO SECTION WITH ANIMATED QUIZ RECTANGLE */}
      <section className="mx-auto max-w-[1120px] px-4 sm:px-6 pt-10 pb-14 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Hero Column */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#EFF6FF] to-[#FFF7ED] dark:from-[#18181B] dark:to-[#221C16] border border-[#BFDBFE]/60 dark:border-[#27272A] px-3.5 py-1 text-xs font-semibold">
              <Flame className="h-3.5 w-3.5 text-[#F97316] animate-pulse" />
              <span className="text-[#2563EB] dark:text-blue-400">
                {t("Curiosity Sparks Knowledge", "जिज्ञासा से ज्ञान का उदय")}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#0F2A5C] dark:text-[#FAFAFA] leading-[1.15]">
              {t(
                "Master Any Subject. Validate Your Skills. Elevate Your Future.",
                "किसी भी विषय में महारत हासिल करें। अपने ज्ञान को प्रमाणित करें। आगे बढ़ते रहें।"
              )}
            </h1>

            <p className="text-base sm:text-lg text-[#475569] dark:text-[#A1A1AA] leading-relaxed max-w-xl">
              {t(
                "Build custom assessments, compete with motivated peers, and earn verifiable credentials—all in one dynamic, open learning ecosystem.",
                "कस्टम क्विज़ तैयार करें, सहपाठियों के साथ प्रतिस्पर्धा करें और डिजिटल रूप से सत्यापित प्रमाणपत्र अर्जित करें—सब कुछ एक आधुनिक मंच पर।"
              )}
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
              <Link href="/create-quiz">
                <Button
                  size="lg"
                  className="w-full sm:w-auto font-medium min-h-[2.85rem] bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] text-white rounded-xl shadow-md hover:shadow-lg transition-all"
                >
                  <Sparkles className="h-4 w-4 mr-2 text-[#F97316]" />
                  {t("Design an Assessment", "नया क्विज़ बनाएं")}
                </Button>
              </Link>
              <Link href="/marketplace">
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full sm:w-auto font-medium min-h-[2.85rem] border-[#BFDBFE] dark:border-[#27272A] bg-white dark:bg-[#18181B] text-[#2563EB] dark:text-blue-400 hover:bg-[#EFF6FF] dark:hover:bg-[#27272A] dark:hover:text-white rounded-xl shadow-xs"
                >
                  {t("Explore Challenges", "चुनौतियां देखें")}
                  <ArrowRight className="h-4 w-4 ml-2 text-[#F97316]" />
                </Button>
              </Link>
            </div>
          </div>

          {/* Right Hero Column: ANIMATED LEARNING & QUIZ RECTANGLE */}
          <div className="lg:col-span-6 flex justify-center">
            <div className="w-full">
              <AnimatedQuizCard />
            </div>
          </div>
        </div>
      </section>

      {/* 2. PARTNER SPOTLIGHT CARD (HOVER ZOOM + SHADOW) */}
      <section className="mx-auto max-w-[1120px] px-4 sm:px-6 pb-12">
        <div className="w-full rounded-2xl border border-[#FED7AA]/45 dark:border-[#27272A] bg-white dark:bg-[#121214] p-6 shadow-[0_8px_22px_-6px_rgba(249,115,22,0.08),0_3px_10px_-4px_rgba(249,115,22,0.04)] hover:shadow-[0_18px_36px_-6px_rgba(249,115,22,0.15),0_8px_16px_-4px_rgba(249,115,22,0.09)] dark:shadow-[0_10px_30px_-5px_rgba(249,115,22,0.06),0_4px_12px_rgba(0,0,0,0.7)] dark:hover:shadow-[0_24px_45px_-6px_rgba(249,115,22,0.15),0_10px_20px_rgba(0,0,0,0.85)] hover:-translate-y-1.5 hover:scale-[1.01] hover:border-[#F97316]/40 transition-all duration-300 relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#2563EB] via-[#3B82F6] to-[#F97316]" />

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pt-2">
            <div className="flex items-start sm:items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white font-extrabold text-xl shadow-md">
                VC
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
                    Vijay Classes
                  </h3>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 text-xs font-semibold text-[#166534] dark:text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#166534] dark:bg-emerald-400 animate-pulse"></span>
                    {t("Verified Academic Spotlight", "सत्यापित शैक्षणिक केंद्र")}
                  </span>
                </div>
                <p className="text-xs font-medium text-[#F97316] dark:text-orange-400">
                  {t("Premier Institute for Administrative & Civil Exams", "प्रशासनिक एवं सिविल परीक्षाओं के लिए अग्रणी संस्थान")}
                </p>
                <p className="text-xs sm:text-sm text-[#475569] dark:text-[#A1A1AA] leading-relaxed max-w-2xl">
                  {t(
                    "Master Indian Constitution & Governance with expertly structured mock series, detailed answer breakdowns, and nationwide percentile rankings.",
                    "विशेषज्ञों द्वारा तैयार मॉक सीरीज़, विस्तृत समाधान और अखिल भारतीय रैंकिंग के साथ भारतीय संविधान एवं शासन में महारत हासिल करें।"
                  )}
                </p>
              </div>
            </div>

            <div className="shrink-0">
              <Link
                href="/marketplace?partner=true"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] hover:from-[#1D4ED8] hover:to-[#1E40AF] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm hover:shadow-md transition-all group-hover:translate-x-1"
              >
                <span>{t("Discover Institute Challenges", "संस्थान आधारित क्विज़ देखें")}</span>
                <ArrowRight className="h-4 w-4 text-[#F97316]" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. SECTION: ONE PLACE TO LEARN AND LEAD (3 CARDS WITH HOVER ZOOM & SHADOW) */}
      <section className="mx-auto max-w-[1120px] px-4 sm:px-6 py-14 border-t border-[#E2E8F0] dark:border-[#27272A]">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#F97316] dark:text-orange-400 mb-2">
            {t("Core Platform Capabilities", "प्लेटफ़ॉर्म की मुख्य विशेषताएं")}
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F2A5C] dark:text-[#FAFAFA]">
            {t("Turn every practice session into measurable mastery.", "अपने प्रत्येक अभ्यास सत्र को ठोस सफलता में बदलें।")}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Explore Skill Arenas */}
          <Card className="p-6 sm:p-8 flex flex-col justify-between rounded-2xl border border-[#FED7AA]/70 dark:border-[#27272A] bg-white dark:bg-[#121214] shadow-[0_12px_30px_-5px_rgba(249,115,22,0.15),0_4px_12px_-4px_rgba(249,115,22,0.08)] hover:shadow-[0_25px_50px_-6px_rgba(249,115,22,0.30),0_12px_24px_-4px_rgba(249,115,22,0.18)] dark:shadow-[0_12px_30px_-5px_rgba(249,115,22,0.08),0_4px_12px_rgba(0,0,0,0.7)] dark:hover:shadow-[0_25px_50px_-6px_rgba(249,115,22,0.24),0_12px_24px_rgba(0,0,0,0.85)] hover:-translate-y-2 hover:scale-[1.03] hover:border-[#2563EB]/50 dark:hover:border-blue-500/50 transition-all duration-300 group">
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EFF6FF] dark:bg-[#18181B] text-[#2563EB] dark:text-blue-400 mb-5 group-hover:bg-[#2563EB] group-hover:text-white transition-colors">
                <Compass className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-[#0F2A5C] dark:text-[#FAFAFA] mb-2 group-hover:text-[#2563EB] dark:group-hover:text-blue-400 transition-colors">
                {t("Explore Skill Arenas", "कौशल अखाड़ा खोजें")}
              </h3>
              <p className="text-sm text-[#475569] dark:text-[#A1A1AA] leading-relaxed mb-6">
                {t(
                  "Browse an expansive library of community and expert quizzes tailored to your topic, language, and difficulty level.",
                  "अपने पसंदीदा विषय, भाषा और कठिनाई स्तर के अनुरूप तैयार सामुदायिक एवं विशेषज्ञ क्विज़ के विशाल संग्रह को देखें।"
                )}
              </p>
            </div>
            <Link
              href="/marketplace"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] dark:text-blue-400 group-hover:text-[#F97316] transition-colors"
            >
              <span>{t("Start Exploring", "खोज शुरू करें")}</span>
              <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </Card>

          {/* Card 2: Design & Publish */}
          <Card className="p-6 sm:p-8 flex flex-col justify-between rounded-2xl border border-[#FED7AA]/70 dark:border-[#27272A] bg-white dark:bg-[#121214] shadow-[0_12px_30px_-5px_rgba(249,115,22,0.15),0_4px_12px_-4px_rgba(249,115,22,0.08)] hover:shadow-[0_25px_50px_-6px_rgba(249,115,22,0.30),0_12px_24px_-4px_rgba(249,115,22,0.18)] dark:shadow-[0_12px_30px_-5px_rgba(249,115,22,0.08),0_4px_12px_rgba(0,0,0,0.7)] dark:hover:shadow-[0_25px_50px_-6px_rgba(249,115,22,0.24),0_12px_24px_rgba(0,0,0,0.85)] hover:-translate-y-2 hover:scale-[1.03] hover:border-[#F97316]/70 dark:hover:border-orange-500/50 transition-all duration-300 group">
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FFF7ED] dark:bg-[#221C16] text-[#EA580C] dark:text-orange-400 mb-5 group-hover:bg-[#F97316] group-hover:text-white transition-colors">
                <Sparkles className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-[#0F2A5C] dark:text-[#FAFAFA] mb-2 group-hover:text-[#EA580C] dark:group-hover:text-orange-400 transition-colors">
                {t("Design & Publish", "डिज़ाइन करें और साझा करें")}
              </h3>
              <p className="text-sm text-[#475569] dark:text-[#A1A1AA] leading-relaxed mb-6">
                {t(
                  "Craft interactive assessments in minutes and distribute them effortlessly to your students, peers, or audience.",
                  "मिनटों में इंटरैक्टिव मूल्यांकन तैयार करें और उन्हें अपने छात्रों, साथियों या समुदाय के साथ सहजता से साझा करें।"
                )}
              </p>
            </div>
            <Link
              href="/create-quiz"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#EA580C] dark:text-orange-400 group-hover:text-[#2563EB] transition-colors"
            >
              <span>{t("Launch Your Quiz", "अपना क्विज़ शुरू करें")}</span>
              <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </Card>

          {/* Card 3: Partner As An Institute */}
          <Card className="p-6 sm:p-8 flex flex-col justify-between rounded-2xl border border-[#FED7AA]/70 dark:border-[#27272A] bg-white dark:bg-[#121214] shadow-[0_12px_30px_-5px_rgba(249,115,22,0.15),0_4px_12px_-4px_rgba(249,115,22,0.08)] hover:shadow-[0_25px_50px_-6px_rgba(249,115,22,0.30),0_12px_24px_-4px_rgba(249,115,22,0.18)] dark:shadow-[0_12px_30px_-5px_rgba(249,115,22,0.08),0_4px_12px_rgba(0,0,0,0.7)] dark:hover:shadow-[0_25px_50px_-6px_rgba(249,115,22,0.24),0_12px_24px_rgba(0,0,0,0.85)] hover:-translate-y-2 hover:scale-[1.03] hover:border-[#2563EB]/50 dark:hover:border-blue-500/50 transition-all duration-300 group">
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EFF6FF] dark:bg-[#18181B] text-[#2563EB] dark:text-blue-400 mb-5 group-hover:bg-[#2563EB] group-hover:text-white transition-colors">
                <Building2 className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-[#0F2A5C] dark:text-[#FAFAFA] mb-2 group-hover:text-[#2563EB] dark:group-hover:text-blue-400 transition-colors">
                {t("Partner As An Institute", "एक संस्थान के रूप में जुड़ें")}
              </h3>
              <p className="text-sm text-[#475569] dark:text-[#A1A1AA] leading-relaxed mb-6">
                {t(
                  "Onboard your academy or company to publish certified examinations, track cohort performance, and issue verified credentials.",
                  "प्रमाणित परीक्षाएं प्रकाशित करने, छात्रों के प्रदर्शन को ट्रैक करने और मान्य क्रेडेंशियल जारी करने के लिए अपनी अकादमी को जोड़ें।"
                )}
              </p>
            </div>
            <Link
              href="/organization/register"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] dark:text-blue-400 group-hover:text-[#F97316] transition-colors"
            >
              <span>{t("Enroll Institute", "संस्थान जोड़ें")}</span>
              <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </Card>
        </div>
      </section>

      {/* 4. SECTION: ACCREDITED LEARNING PARTNERS */}
      <section className="mx-auto max-w-[1120px] px-4 sm:px-6 py-14 border-t border-[#E2E8F0] dark:border-[#27272A]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#2563EB] dark:text-blue-400 mb-1">
              {t("Trusted Educational Network", "विश्वसनीय शिक्षण नेटवर्क")}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F2A5C] dark:text-[#FAFAFA]">
              {t("Accredited Knowledge Partners", "मान्यता प्राप्त ज्ञान भागीदार")}
            </h2>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-[#DBEAFE] dark:border-[#27272A] bg-white dark:bg-[#18181B] px-3.5 py-1 text-xs font-semibold text-[#475569] dark:text-[#A1A1AA] shadow-xs">
            <Award className="h-3.5 w-3.5 text-[#F97316]" />
            <span>{partners.length || 1} {t("active institutions", "सक्रिय संस्थान")}</span>
          </div>
        </div>

        {/* Partners Cards with Hover Zoom & Shadow */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {(partners.length > 0 ? partners : [{ id: "org-1", name: "Vijay Classes", slug: "vijay-classes", description: "Premier competitive exams coaching institute.", status: "APPROVED" }]).map((partner) => (
            <Link
              key={partner.id}
              href={`/marketplace?partner=true`}
              className="flex items-center justify-between rounded-2xl border border-[#FED7AA]/60 dark:border-[#27272A] bg-white dark:bg-[#121214] p-5 hover:border-[#F97316] dark:hover:border-orange-500 shadow-[0_8px_22px_-4px_rgba(249,115,22,0.12)] hover:shadow-[0_18px_35px_-5px_rgba(249,115,22,0.26)] hover:-translate-y-1.5 hover:scale-[1.02] transition-all duration-300 group"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white font-bold text-base shadow-xs group-hover:from-[#F97316] group-hover:to-[#EA580C] transition-all">
                  {partner.name.substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#0F2A5C] dark:text-[#FAFAFA] group-hover:text-[#2563EB] dark:group-hover:text-blue-400 transition-colors">
                    {partner.name}
                  </h3>
                  <span className="text-xs text-[#64748B] dark:text-[#A1A1AA] flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                    {t("Verified Academic Partner", "सत्यापित शैक्षणिक भागीदार")}
                  </span>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#94A3B8] group-hover:text-[#F97316] transition-transform group-hover:translate-x-1" />
            </Link>
          ))}
        </div>
      </section>

      {/* 5. SECTION: AUTOMATIC FEEDBACK SLIDER WITH HOVER ZOOM & SHADOW */}
      <section className="mx-auto max-w-[1120px] px-4 sm:px-6 py-14 border-t border-[#E2E8F0] dark:border-[#27272A]">
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#F97316] mb-1">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t("Authentic Community Stories", "सच्चे सामुदायिक अनुभव")}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F2A5C] dark:text-[#FAFAFA]">
              {t("Voices of Our Community", "हमारे समुदाय के अनुभव")}
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-[#A1A1AA] mt-1">
              {t(
                "Authentic reviews and testimonials from learners and educators advancing their skills every day on Quiz Mania",
                "Quiz Mania पर हर दिन अपने ज्ञान को निखारने वाले शिक्षार्थियों और शिक्षकों की सच्ची समीक्षाएं"
              )}
            </p>
          </div>

          {/* Carousel Controls & Auto-status */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#EFF6FF] dark:bg-[#18181B] text-[#2563EB] dark:text-blue-400 border border-[#DBEAFE] dark:border-[#27272A] shadow-2xs">
              <span className={`h-2 w-2 rounded-full ${isCarouselHovered ? "bg-amber-400" : "bg-emerald-500 animate-pulse"}`} />
              <span>{isCarouselHovered ? t("Paused on hover", "रोकने के लिए होवर किया") : t("Auto-sliding", "स्वतः चल रहा है")}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollCarousel("left")}
                aria-label="Previous review"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#18181B] text-[#475569] dark:text-[#A1A1AA] hover:bg-[#EFF6FF] dark:hover:bg-[#27272A] hover:text-[#2563EB] dark:hover:text-white transition-all shadow-xs hover:scale-105 active:scale-95"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollCarousel("right")}
                aria-label="Next review"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#18181B] text-[#475569] dark:text-[#A1A1AA] hover:bg-[#EFF6FF] dark:hover:bg-[#27272A] hover:text-[#2563EB] dark:hover:text-white transition-all shadow-xs hover:scale-105 active:scale-95"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Carousel Container: Automatic sliding with pause on hover */}
        <div
          ref={carouselRef}
          onScroll={handleCarouselScroll}
          onMouseEnter={() => setIsCarouselHovered(true)}
          onMouseLeave={() => setIsCarouselHovered(false)}
          className="flex gap-6 overflow-x-auto pb-4 pt-2 scrollbar-none snap-x scroll-smooth"
        >
          {feedbacks.map((fb) => (
            <Card
              key={fb.id}
              className="min-w-[300px] sm:min-w-[340px] max-w-[360px] p-6 flex flex-col justify-between snap-start border border-[#FED7AA]/70 dark:border-[#27272A] bg-white dark:bg-[#121214] shadow-[0_10px_30px_-5px_rgba(249,115,22,0.16),0_4px_12px_-4px_rgba(249,115,22,0.08)] hover:shadow-[0_24px_48px_-6px_rgba(249,115,22,0.30),0_12px_24px_-4px_rgba(249,115,22,0.18)] dark:shadow-[0_10px_30px_-5px_rgba(249,115,22,0.08),0_4px_12px_rgba(0,0,0,0.7)] dark:hover:shadow-[0_24px_48px_-6px_rgba(249,115,22,0.22),0_12px_24px_rgba(0,0,0,0.85)] hover:-translate-y-2 hover:scale-[1.03] hover:border-[#F97316]/60 rounded-2xl transition-all duration-300"
            >
              <div>
                {/* 5 Yellow Stars */}
                <div className="flex items-center gap-1 mb-3">
                  {[...Array(fb.rating || 5)].map((_, i) => (
                    <Star
                      key={i}
                      className="h-4 w-4 fill-[#F59E0B] text-[#F59E0B]"
                    />
                  ))}
                </div>

                {/* Comment text */}
                <p className="text-sm text-[#0F2A5C] dark:text-[#FAFAFA] font-medium leading-relaxed mb-6">
                  &ldquo;{fb.comment}&rdquo;
                </p>
              </div>

              {/* Footer: User + Date */}
              <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#27272A] flex items-center justify-between text-xs text-[#64748B] dark:text-[#A1A1AA]">
                <span className="font-semibold text-[#475569] dark:text-[#D4D4D8]">
                  {fb.userName || "Quiz Mania learner"}
                </span>
                <span>{formatQuizDate(fb.createdAt)}</span>
              </div>
            </Card>
          ))}
        </div>

        {/* Interactive Dots Pagination */}
        {feedbacks.length > 1 && (
          <div className="flex items-center justify-center gap-2 pt-5">
            {feedbacks.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => scrollToSlide(idx)}
                aria-label={`Slide to review ${idx + 1}`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  activeSlide === idx
                    ? "w-7 bg-[#2563EB] dark:bg-blue-400"
                    : "w-2 bg-[#CBD5E1] dark:bg-[#3F3F46] hover:bg-[#94A3B8]"
                }`}
              />
            ))}
          </div>
        )}
      </section>

      {/* 6. FLOATING BUTTON: "Leave Feedback" */}
      <button
        onClick={() => setFeedbackModalOpen(true)}
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] hover:from-[#1D4ED8] hover:to-[#1E40AF] px-5 py-3 text-sm font-semibold text-white shadow-xl hover:shadow-2xl hover:scale-105 transition-all"
        aria-label="Leave feedback"
      >
        <MessageSquarePlus className="h-4 w-4 text-[#F97316]" />
        <span>{t("Leave Feedback", "प्रतिक्रिया साझा करें")}</span>
      </button>

      {/* 7. FEEDBACK SUBMISSION MODAL */}
      {feedbackModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#121214] p-6 sm:p-8 shadow-2xl border border-[#E2E8F0] dark:border-[#27272A] animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#27272A] mb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#F97316]">
                  {t("Shape Quiz Mania's Future", "Quiz Mania को बेहतर बनाने में सहयोग दें")}
                </span>
                <h3 className="text-xl font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
                  {t("We value your thoughts.", "आपके विचार हमारे लिए अमूल्य हैं।")}
                </h3>
              </div>
              <button
                onClick={() => setFeedbackModalOpen(false)}
                className="text-[#94A3B8] hover:text-[#0F2A5C] dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs text-[#64748B] dark:text-[#A1A1AA] mb-5 leading-relaxed">
              {t(
                "Tell us what you love, propose new capabilities, or report an issue. Our product team reads and acts on every suggestion.",
                "हमें बताएं कि आपको क्या पसंद आया, नए विचार साझा करें या किसी समस्या की रिपोर्ट करें। हमारी टीम हर सुझाव पर काम करती है।"
              )}
            </p>

            <form onSubmit={handleFeedbackSubmit} className="space-y-4">
              {/* Category chips */}
              <div>
                <label className="text-xs font-semibold text-[#475569] dark:text-[#D4D4D8] mb-2 block">
                  {t("Feedback Topic", "प्रतिक्रिया का विषय")}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: "suggestion", labelEn: "Feature Idea", labelHi: "नया सुझाव" },
                    { id: "problem", labelEn: "Bug / Issue", labelHi: "तकनीकी समस्या" },
                    { id: "somethingLike", labelEn: "What I Loved", labelHi: "पसंदीदा पहलू" },
                    { id: "somethingElse", labelEn: "Other Remark", labelHi: "अन्य विचार" },
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setUserCategory(cat.id)}
                      className={`px-3 py-2 text-xs font-medium rounded-xl border text-left transition-all ${
                        userCategory === cat.id
                          ? "border-[#2563EB] bg-[#EFF6FF] dark:bg-[#18181B] text-[#2563EB] dark:text-blue-400 font-bold shadow-xs"
                          : "border-[#E2E8F0] dark:border-[#27272A] text-[#475569] dark:text-[#A1A1AA] hover:bg-[#F8FAFC] dark:hover:bg-[#18181B] dark:hover:text-[#FAFAFA]"
                      }`}
                    >
                      {t(cat.labelEn, cat.labelHi)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Star rating selector */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#475569] dark:text-[#D4D4D8]">
                    {t("Rate Your Experience", "अपना अनुभव रेट करें")}
                  </label>
                  <span className="text-xs font-bold text-[#F59E0B]">
                    {userRating === 1 && t("Needs Improvement", "काफी सुधार की आवश्यकता")}
                    {userRating === 2 && t("Fair", "सामान्य")}
                    {userRating === 3 && t("Good", "अच्छा")}
                    {userRating === 4 && t("Very Good", "बहुत अच्छा")}
                    {userRating === 5 && t("Outstanding", "उत्कृष्ट")}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setUserRating(star)}
                      className="p-1 focus:outline-none hover:scale-125 transition-transform"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          star <= userRating
                            ? "fill-[#F59E0B] text-[#F59E0B]"
                            : "text-[#CBD5E1] dark:text-[#3F3F46]"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Comment text area */}
              <div>
                <label className="text-xs font-semibold text-[#475569] dark:text-[#D4D4D8] mb-1.5 block">
                  {t("Your Message", "आपका संदेश")}
                </label>
                <textarea
                  required
                  rows={4}
                  value={userComment}
                  onChange={(e) => setUserComment(e.target.value)}
                  placeholder={t(
                    "Tell us what happened or what you would like to see…",
                    "क्या हुआ या आप क्या बेहतर देखना चाहेंगे? हमें बताएं…"
                  )}
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#18181B] p-3 text-xs sm:text-sm text-[#0F2A5C] dark:text-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              {/* Reply Email */}
              <div>
                <label className="text-xs font-semibold text-[#475569] dark:text-[#D4D4D8] mb-1.5 block">
                  {t("Contact Email (optional)", "ईमेल (वैकल्पिक)")}
                </label>
                <input
                  type="email"
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-10 rounded-xl border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#18181B] px-3 text-xs sm:text-sm text-[#0F2A5C] dark:text-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              {/* Consent checkbox */}
              <label className="flex items-start gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={publicConsent}
                  onChange={(e) => setPublicConsent(e.target.checked)}
                  className="mt-0.5 rounded border-[#E2E8F0] dark:border-[#27272A] text-[#2563EB] focus:ring-[#2563EB]"
                />
                <span className="text-[11px] text-[#64748B] dark:text-[#A1A1AA] leading-tight">
                  {t(
                    "Quiz Mania may display my feedback publicly without my name or email. Publication is subject to administrator review.",
                    "Quiz Mania आपकी बात को नाम और ईमेल छिपाकर सार्वजनिक रूप से साझा कर सकता है।"
                  )}
                </span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-[#27272A]">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setFeedbackModalOpen(false)}
                  className="dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA] dark:hover:bg-[#27272A]"
                >
                  {t("Cancel", "रद्द करें")}
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={submittingFeedback || !userComment.trim()}
                  className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
                >
                  {submittingFeedback ? t("Sending…", "भेज रहे हैं…") : t("Submit Feedback", "प्रतिक्रिया भेजें")}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
