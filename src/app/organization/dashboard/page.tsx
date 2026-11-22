"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Users,
  BookOpen,
  Megaphone,
  Plus,
  Mail,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/context/language-context";
import { useToast } from "@/context/toast-context";
import { QuizCard, QuizCardData } from "@/components/quiz/quiz-card";

interface Member {
  id: string;
  email: string;
  role: string;
  joinedAt: string;
}

export default function OrganizationDashboardPage() {
  const { t } = useLanguage();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<"members" | "quizzes" | "promotions">("members");
  const [inviteEmail, setInviteEmail] = useState("");
  const [members, setMembers] = useState<Member[]>([
    { id: "mem-1", email: "admin@vijayclasses.com", role: "ADMIN", joinedAt: "2026-11-10T00:00:00.000Z" },
    { id: "mem-2", email: "faculty@vijayclasses.com", role: "MEMBER", joinedAt: "2026-11-12T00:00:00.000Z" },
  ]);
  const [orgQuizzes, setOrgQuizzes] = useState<QuizCardData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/quizzes?partner=true")
      .then((r) => r.json())
      .then((d) => setOrgQuizzes(d.quizzes || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    try {
      const res = await fetch("/api/organizations/org-vijay-classes-001/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail.trim() }),
      });

      if (res.ok) {
        const data = await res.json();
        setMembers((prev) => [...prev, data.member]);
        toast(t("Member invitation sent!", "सदस्य आमंत्रण भेजा गया!"));
        setInviteEmail("");
      }
    } catch {
      toast(t("Failed to invite member", "सदस्य को आमंत्रित करने में विफल"), "error");
    }
  };

  return (
    <div className="mx-auto max-w-[1120px] px-4 sm:px-6 py-8 space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2563EB] text-white font-bold text-lg">
            VC
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-[#0F2A5C]">
                Vijay Classes
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-bold text-[#166534]">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{t("APPROVED PARTNER", "स्वीकृत पार्टनर")}</span>
              </span>
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              {t("Organization Administration & Competition Management", "संगठन प्रशासन और प्रतियोगिता प्रबंधन")}
            </p>
          </div>
        </div>

        <Link href="/create-quiz">
          <Button variant="primary" size="sm" className="flex items-center gap-1.5">
            <Plus className="h-4 w-4" />
            <span>{t("Create Partner Quiz", "पार्टनर क्विज़ बनाएं")}</span>
          </Button>
        </Link>
      </div>

      {/* Tabs Row */}
      <div className="flex items-center gap-2 border-b border-[#E2E8F0]">
        {[
          { id: "members" as const, label: t("Manage Members", "सदस्य प्रबंधित करें"), icon: Users, count: members.length },
          { id: "quizzes" as const, label: t("Manage Quizzes", "क्विज़ प्रबंधित करें"), icon: BookOpen, count: orgQuizzes.length },
          { id: "promotions" as const, label: t("Promotions & Offers", "प्रमोशन और ऑफ़र"), icon: Megaphone },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold border-b-2 transition-all ${
                activeTab === tab.id
                  ? "border-[#2563EB] text-[#2563EB]"
                  : "border-transparent text-[#64748B] hover:text-[#0F2A5C]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="rounded-full bg-[#EFF6FF] text-[#2563EB] px-2 py-0.2 text-[10px]">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: MANAGE MEMBERS */}
      {activeTab === "members" && (
        <div className="space-y-6">
          {/* Invite Form */}
          <Card className="p-6 bg-white border border-[#E2E8F0] rounded-2xl shadow-sm">
            <h3 className="text-sm font-bold text-[#0F2A5C] mb-2">
              {t("Invite New Team Member", "नए टीम सदस्य को आमंत्रित करें")}
            </h3>
            <p className="text-xs text-[#64748B] mb-4">
              {t("Team members can create and review quizzes on behalf of your organization.", "टीम के सदस्य आपके संगठन की ओर से प्रश्नोत्तरी बना और देख सकते हैं।")}
            </p>
            <form onSubmit={handleInvite} className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#94A3B8]" />
                <Input
                  type="email"
                  required
                  placeholder="colleague@organization.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="pl-9 text-xs sm:text-sm"
                />
              </div>
              <Button type="submit" variant="primary" size="sm">
                <Plus className="h-4 w-4 mr-1.5" />
                <span>{t("Send Invite", "आमंत्रण भेजें")}</span>
              </Button>
            </form>
          </Card>

          {/* Members Roster */}
          <Card className="p-6 bg-white border border-[#E2E8F0] rounded-2xl shadow-sm">
            <h3 className="text-sm font-bold text-[#0F2A5C] mb-4">
              {t("Active Members", "सक्रिय सदस्य")} ({members.length})
            </h3>
            <div className="divide-y divide-[#E2E8F0]">
              {members.map((mem) => (
                <div key={mem.id} className="py-3 flex items-center justify-between text-xs sm:text-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EFF6FF] text-[#2563EB] font-bold text-xs">
                      {mem.email.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <span className="font-semibold text-[#0F2A5C] block">{mem.email}</span>
                      <span className="text-[11px] text-[#64748B]">
                        {t("Joined:", "शामिल:")} {new Date(mem.joinedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#F1F5F9] text-[#475569] px-2.5 py-1 text-xs font-semibold">
                    {mem.role}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* TAB 2: MANAGE QUIZZES */}
      {activeTab === "quizzes" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0F2A5C]">
              {t("Organization Quizzes", "संगठन प्रश्नोत्तरी")}
            </h2>
            <Link href="/create-quiz">
              <Button variant="primary" size="sm">
                <Plus className="h-4 w-4 mr-1.5" />
                <span>{t("Create Quiz", "क्विज़ बनाएं")}</span>
              </Button>
            </Link>
          </div>

          {loading ? (
            <div className="py-16 text-center text-xs text-[#64748B]">Loading quizzes...</div>
          ) : orgQuizzes.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {orgQuizzes.map((quiz) => (
                <QuizCard key={quiz.id} quiz={quiz} />
              ))}
            </div>
          ) : (
            <Card className="p-12 text-center border-dashed border-[#E2E8F0]">
              <p className="text-sm font-semibold text-[#0F2A5C] mb-2">
                {t("No partner quizzes created yet", "अभी तक कोई पार्टनर क्विज़ नहीं बनाई गई है")}
              </p>
              <Link href="/create-quiz">
                <Button variant="primary" size="sm">
                  {t("Create First Quiz", "पहला क्विज़ बनाएं")}
                </Button>
              </Link>
            </Card>
          )}
        </div>
      )}

      {/* TAB 3: PROMOTIONS */}
      {activeTab === "promotions" && (
        <Card className="p-6 sm:p-8 bg-white border border-[#E2E8F0] rounded-2xl shadow-sm space-y-6">
          <div>
            <h2 className="text-lg font-bold text-[#0F2A5C] mb-1">
              {t("Live Partner Promotion & Offer", "लाइव पार्टनर प्रमोशन और ऑफ़र")}
            </h2>
            <p className="text-xs text-[#64748B]">
              {t("Your organization is currently featured in the Home Page hero floating card.", "आपका संगठन वर्तमान में मुख्य पृष्ठ के हीरो फ्लोटिंग कार्ड में प्रदर्शित है।")}
            </p>
          </div>

          <div className="rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-semibold text-[#166534]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{t("Active Promotion", "सक्रिय प्रमोशन")}</span>
              </span>
              <span className="text-xs font-mono font-semibold text-[#2563EB]">
                {t("Featured on Home Hero", "होम हीरो पर प्रदर्शित")}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#0F2A5C] font-semibold">
              &ldquo;Access curated Indian Polity & Governance test series with comprehensive explanations and benchmark scoring.&rdquo;
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <Card className="p-4 border border-[#E2E8F0] bg-[#F8FAFC]">
              <span className="text-[#64748B] block mb-1">{t("Impressions", "इम्प्रेशन्स")}</span>
              <strong className="text-lg font-bold text-[#0F2A5C]">1,420</strong>
            </Card>
            <Card className="p-4 border border-[#E2E8F0] bg-[#F8FAFC]">
              <span className="text-[#64748B] block mb-1">{t("Quiz Clicks", "क्विज़ क्लिक्स")}</span>
              <strong className="text-lg font-bold text-[#0F2A5C]">385</strong>
            </Card>
            <Card className="p-4 border border-[#E2E8F0] bg-[#F8FAFC]">
              <span className="text-[#64748B] block mb-1">{t("Enrollment Rate", "नामांकन दर")}</span>
              <strong className="text-lg font-bold text-[#166534]">27.1%</strong>
            </Card>
          </div>
        </Card>
      )}
    </div>
  );
}
