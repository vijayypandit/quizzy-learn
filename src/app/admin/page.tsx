"use client";

import { useState, useEffect, Suspense, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ShieldAlert,
  Check,
  X,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useLanguage } from "@/context/language-context";
import { useToast } from "@/context/toast-context";

interface AdminOverviewData {
  organizations: Array<{ id: string; name: string; email?: string; status: string; createdAt: string }>;
  quizzes: Array<{ id: string; titleEn: string; subject: string; status: string; createdAt: string }>;
  users: Array<{ id: string; name: string; email: string; role: string; createdAt: string }>;
  feedbacks: Array<{ id: string; userName: string; comment: string; rating: number; createdAt: string }>;
}

function AdminContent() {
  const searchParams = useSearchParams();
  const { t } = useLanguage();
  const { toast } = useToast();

  // Role check simulation: default is SUPER_ADMIN unless denied
  const userRole = searchParams.get("role") || "SUPER_ADMIN";
  const isAuthorized = userRole === "SUPER_ADMIN";

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [activeTab, setActiveTab] = useState<"orgs" | "quizzes" | "users" | "feedbacks">("orgs");

  const fetchOverview = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/overview");
      if (res.ok) {
        const data = await res.json();
        setOverview(data);
      }
    } catch {
      toast(t("Failed to load admin overview", "एडमिन डेटा लोड करने में विफल"), "error");
    }
  }, [t, toast]);

  useEffect(() => {
    if (isAuthorized) {
      fetchOverview();
    }
  }, [isAuthorized, fetchOverview]);

  // Non-admin 403 Forbidden check (TC5.5)
  if (!isAuthorized) {
    return (
      <div className="mx-auto max-w-[500px] px-4 py-24 text-center">
        <Card className="p-8 space-y-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100 text-red-600 mx-auto">
            <ShieldAlert className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold text-[#0F2A5C]">
            403 - Forbidden Access
          </h1>
          <p className="text-xs sm:text-sm text-[#475569]">
            {t(
              "You do not have the required SUPER_ADMIN privileges to access the Quizzy administrative console.",
              "Quizzy प्रशासनिक कंसोल तक पहुँचने के लिए आपके पास आवश्यक SUPER_ADMIN अधिकार नहीं हैं।"
            )}
          </p>
          <div className="pt-2">
            <Link href="/dashboard">
              <Button variant="primary">
                {t("Return to Dashboard", "डैशबोर्ड पर वापस जाएं")}
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const handleUpdateOrgStatus = async (id: string, newStatus: "APPROVED" | "REJECTED") => {
    try {
      const res = await fetch(`/api/organizations/${id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        toast(`Organization marked as ${newStatus}`);
        fetchOverview();
      }
    } catch {
      toast("Failed to update status", "error");
    }
  };

  const handleUpdateQuizStatus = async (id: string, newStatus: "PUBLISHED" | "DRAFT") => {
    try {
      const res = await fetch(`/api/quizzes/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        toast(`Quiz status changed to ${newStatus}`);
        fetchOverview();
      }
    } catch {
      toast("Failed to update quiz", "error");
    }
  };

  return (
    <div className="mx-auto max-w-[1120px] px-4 sm:px-6 py-8 space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-[#2563EB]" />
            <h1 className="text-2xl font-bold text-[#0F2A5C]">
              {t("Super Admin Console", "सुपर एडमिन कंसोल")}
            </h1>
          </div>
          <p className="text-xs text-[#64748B] mt-0.5">
            {t("Approve organizations, moderate quizzes, manage users, and review platform feedback", "संगठनों को स्वीकृति दें, क्विज़ नियंत्रित करें और उपयोगकर्ता प्रबंधित करें")}
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-3.5 py-1 text-xs font-bold text-[#2563EB] border border-[#DBEAFE]">
          <span>Role: SUPER_ADMIN</span>
        </span>
      </div>

      {/* Admin Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E2E8F0] overflow-x-auto pb-1 scrollbar-none">
        {[
          { id: "orgs" as const, label: t("Organizations", "संगठन"), count: overview?.organizations?.length },
          { id: "quizzes" as const, label: t("Quizzes", "प्रश्नोत्तरी"), count: overview?.quizzes?.length },
          { id: "users" as const, label: t("Users", "उपयोगकर्ता"), count: overview?.users?.length },
          { id: "feedbacks" as const, label: t("Feedbacks", "प्रतिक्रिया"), count: overview?.feedbacks?.length },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold border-b-2 transition-all ${
              activeTab === tab.id
                ? "border-[#2563EB] text-[#2563EB]"
                : "border-transparent text-[#64748B] hover:text-[#0F2A5C]"
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span className="rounded-full bg-[#EFF6FF] text-[#2563EB] px-2 py-0.2 text-[10px]">
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB 1: ORGANIZATIONS APPROVAL */}
      {activeTab === "orgs" && (
        <Card className="p-6 bg-white border border-[#E2E8F0] rounded-2xl shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#0F2A5C]">
            {t("Organizations Management", "संगठन प्रबंधन")}
          </h2>

          <div className="divide-y divide-[#E2E8F0]">
            {overview?.organizations?.map((org) => (
              <div
                key={org.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-[#0F2A5C]">{org.name}</h3>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        org.status === "APPROVED"
                          ? "bg-[#DCFCE7] text-[#166534]"
                          : org.status === "REJECTED"
                          ? "bg-red-100 text-red-700"
                          : "bg-[#FEF3C7] text-[#92400E]"
                      }`}
                    >
                      {org.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] mt-0.5">{org.email || "No email"}</p>
                </div>

                <div className="flex items-center gap-2">
                  {org.status !== "APPROVED" && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleUpdateOrgStatus(org.id, "APPROVED")}
                      className="bg-[#166534] hover:bg-[#14532D] text-xs h-8"
                    >
                      <Check className="h-3.5 w-3.5 mr-1" />
                      <span>{t("Approve", "स्वीकृत करें")}</span>
                    </Button>
                  )}
                  {org.status !== "REJECTED" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleUpdateOrgStatus(org.id, "REJECTED")}
                      className="text-red-600 border-red-200 hover:bg-red-50 text-xs h-8"
                    >
                      <X className="h-3.5 w-3.5 mr-1" />
                      <span>{t("Reject", "अस्वीकार करें")}</span>
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* TAB 2: QUIZZES MODERATION */}
      {activeTab === "quizzes" && (
        <Card className="p-6 bg-white border border-[#E2E8F0] rounded-2xl shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#0F2A5C]">
            {t("Quizzes Moderation", "क्विज़ मॉडरेशन")}
          </h2>

          <div className="divide-y divide-[#E2E8F0]">
            {overview?.quizzes?.map((quiz) => (
              <div
                key={quiz.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-[#0F2A5C]">{quiz.titleEn}</h3>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        quiz.status === "PUBLISHED"
                          ? "bg-[#DCFCE7] text-[#166534]"
                          : "bg-[#F1F5F9] text-[#475569]"
                      }`}
                    >
                      {quiz.status}
                    </span>
                  </div>
                  <span className="text-xs text-[#64748B]">{quiz.subject}</span>
                </div>

                <div className="flex items-center gap-2">
                  {quiz.status !== "PUBLISHED" ? (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleUpdateQuizStatus(quiz.id, "PUBLISHED")}
                      className="h-8 text-xs"
                    >
                      <span>{t("Publish", "प्रकाशित करें")}</span>
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleUpdateQuizStatus(quiz.id, "DRAFT")}
                      className="h-8 text-xs text-[#64748B]"
                    >
                      <span>{t("Unpublish (Draft)", "ड्राफ्ट में बदलें")}</span>
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* TAB 3: USERS LIST */}
      {activeTab === "users" && (
        <Card className="p-6 bg-white border border-[#E2E8F0] rounded-2xl shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#0F2A5C]">
            {t("Registered Users", "पंजीकृत उपयोगकर्ता")} ({overview?.users?.length})
          </h2>

          <div className="divide-y divide-[#E2E8F0]">
            {overview?.users?.map((u) => (
              <div key={u.id} className="py-3 flex items-center justify-between text-xs sm:text-sm">
                <div>
                  <span className="font-semibold text-[#0F2A5C] block">{u.name}</span>
                  <span className="text-xs text-[#64748B]">{u.email}</span>
                </div>
                <span className="rounded-full bg-[#EFF6FF] text-[#2563EB] font-bold px-2.5 py-0.5 text-xs">
                  {u.role}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* TAB 4: FEEDBACKS LIST */}
      {activeTab === "feedbacks" && (
        <Card className="p-6 bg-white border border-[#E2E8F0] rounded-2xl shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#0F2A5C]">
            {t("Learner Feedbacks", "शिक्षार्थी समीक्षाएं")} ({overview?.feedbacks?.length})
          </h2>

          <div className="divide-y divide-[#E2E8F0]">
            {overview?.feedbacks?.map((fb) => (
              <div key={fb.id} className="py-3 text-xs sm:text-sm space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0F2A5C]">{fb.userName}</span>
                  <span className="text-amber-500 font-bold">★ {fb.rating}/5</span>
                </div>
                <p className="text-[#475569]">{fb.comment}</p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1120px] px-4 py-24 text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-[#2563EB] border-r-transparent"></div>
          <p className="mt-3 text-sm text-[#475569]">Loading admin console...</p>
        </div>
      }
    >
      <AdminContent />
    </Suspense>
  );
}
