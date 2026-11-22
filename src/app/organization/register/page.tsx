"use client";

import { useState } from "react";
import Link from "next/link";
import { Building2, ArrowLeft, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/context/language-context";
import { useToast } from "@/context/toast-context";

export default function OrganizationRegisterPage() {
  const { t } = useLanguage();
  const { toast } = useToast();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [logo, setLogo] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedStatus, setSubmittedStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setError(t("Name and Email are required", "नाम और ईमेल आवश्यक हैं"));
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/organizations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          logo: logo.trim() || null,
          email: email.trim(),
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to register organization");
      }

      const data = await res.json();
      setSubmittedStatus(data.organization.status || "PENDING");
      toast(t("Registration submitted! Waiting for approval.", "पंजीकरण सबमिट किया गया! अनुमोदन की प्रतीक्षा है।"));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Registration failed";
      setError(msg);
      toast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedStatus === "PENDING") {
    return (
      <div className="mx-auto max-w-[550px] px-4 py-16 text-center">
        <Card className="p-8 sm:p-10 bg-white border border-[#E2E8F0] rounded-2xl shadow-sm space-y-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FEF3C7] text-[#92400E] mx-auto shadow-sm">
            <Building2 className="h-8 w-8" />
          </div>

          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3.5 py-1 text-xs font-bold text-[#92400E] mb-2 uppercase tracking-wide">
              <span>{t("PENDING", "लंबित")}</span>
            </span>
            <h1 className="text-2xl font-bold text-[#0F2A5C]">
              {t("Waiting for Approval", "अनुमोदन की प्रतीक्षा में")}
            </h1>
          </div>

          <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
            {t(
              "Your organization application has been successfully submitted and is currently PENDING review by the Super Admin team. Once approved, you can manage members, create partner quizzes, and host competitions.",
              "आपके संगठन का आवेदन सफलतापूर्वक सबमिट कर दिया गया है और वर्तमान में सुपर एडमिन टीम द्वारा समीक्षा के लिए लंबित है।"
            )}
          </p>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href="/organization/dashboard">
              <Button variant="secondary" size="sm">
                {t("View Organization Dashboard", "संगठन डैशबोर्ड देखें")}
              </Button>
            </Link>
            <Link href="/">
              <Button variant="primary" size="sm">
                {t("Back to Home", "मुख्य पृष्ठ पर वापस")}
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[600px] px-4 py-12">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#475569] hover:text-[#2563EB] mb-6 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{t("Back to Home", "मुख्य पृष्ठ पर वापस")}</span>
      </Link>

      <Card className="p-8 bg-white border border-[#E2E8F0] rounded-2xl shadow-sm">
        <div className="flex items-center gap-3 pb-4 mb-6 border-b border-[#E2E8F0]">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
            <Building2 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#0F2A5C]">
              {t("Register Organization", "संगठन पंजीकृत करें")}
            </h1>
            <p className="text-xs text-[#64748B]">
              {t("Apply to become an approved Quizzy Learning Partner", "Quizzy लर्निंग पार्टनर बनने के लिए आवेदन करें")}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-[10px] bg-red-50 p-3 text-xs text-red-600">
            <AlertCircle className="h-4 w-4" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-[#0F2A5C] mb-1.5 block">
              {t("Organization Name *", "संगठन का नाम *")}
            </label>
            <Input
              required
              placeholder="e.g. Vijay Classes"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[#0F2A5C] mb-1.5 block">
              {t("Official Contact Email *", "आधिकारिक संपर्क ईमेल *")}
            </label>
            <Input
              required
              type="email"
              placeholder="contact@organization.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[#0F2A5C] mb-1.5 block">
              {t("Description", "संगठन का विवरण")}
            </label>
            <textarea
              rows={3}
              placeholder={t(
                "Coaching institute, educational society, university or company...",
                "कोचिंग संस्थान, शैक्षणिक समाज, विश्वविद्यालय या कंपनी..."
              )}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-[10px] border border-[#E2E8F0] p-3 text-xs sm:text-sm text-[#0F2A5C] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[#0F2A5C] mb-1.5 block">
              {t("Logo Image URL (Optional)", "लोगो छवि URL (वैकल्पिक)")}
            </label>
            <Input
              placeholder="https://example.com/logo.png"
              value={logo}
              onChange={(e) => setLogo(e.target.value)}
            />
          </div>

          <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-end gap-2">
            <Link href="/">
              <Button type="button" variant="outline" size="sm">
                {t("Cancel", "रद्द करें")}
              </Button>
            </Link>
            <Button type="submit" variant="primary" size="sm" disabled={submitting}>
              {submitting ? t("Submitting...", "सबमिट हो रहा है...") : t("Submit Application", "आवेदन सबमिट करें")}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
