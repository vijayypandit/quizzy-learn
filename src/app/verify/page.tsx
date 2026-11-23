"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  Search,
  ArrowRight,
  Award,
  CheckCircle2,
  FileCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useLanguage } from "@/context/language-context";

const SAMPLE_CODES = [
  "QZ-2026-CERT1",
  "QZ-2026-REACT",
  "QZ-2026-PHY",
];

export default function VerifyPortalPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim();
    if (!cleanCode) {
      setError(t("Please enter a certificate code", "कृपया प्रमाणपत्र कोड दर्ज करें"));
      return;
    }
    router.push(`/verify/${encodeURIComponent(cleanCode)}`);
  };

  const handleChipClick = (sampleCode: string) => {
    setCode(sampleCode);
    router.push(`/verify/${encodeURIComponent(sampleCode)}`);
  };

  return (
    <div className="mx-auto max-w-[800px] px-4 sm:px-6 py-16">
      {/* Header Badge & Title */}
      <div className="text-center space-y-4 mb-10">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#EFF6FF] border border-[#DBEAFE] px-4 py-1.5 text-xs font-semibold text-[#2563EB]">
          <ShieldCheck className="h-4 w-4" />
          <span>{t("Quiz Mania Official Credential Registry", "Quiz Mania आधिकारिक क्रेडेंशियल रजिस्ट्री")}</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#0F2A5C] tracking-tight">
          {t("Verify a Certificate of Completion", "पूर्णता प्रमाणपत्र सत्यापित करें")}
        </h1>
        <p className="text-sm sm:text-base text-[#475569] max-w-[560px] mx-auto leading-relaxed">
          {t(
            "Every Quiz Mania certificate comes with a unique, tamper-proof identification code. Enter the certificate code below to authenticate its validity.",
            "प्रत्येक Quiz Mania प्रमाणपत्र में एक अद्वितीय, छेड़छाड़-प्रूफ पहचान कोड होता है। इसकी प्रामाणिकता सत्यापित करने के लिए नीचे कोड दर्ज करें।"
          )}
        </p>
      </div>

      {/* Verification Search Box */}
      <Card className="p-6 sm:p-10 bg-white border border-[#E2E8F0] rounded-2xl shadow-sm mb-10">
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-xs font-bold uppercase tracking-wider text-[#0F2A5C]">
            {t("Enter Certificate Code / ID", "प्रमाणपत्र कोड / आईडी दर्ज करें")}
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-[#94A3B8]" />
              <Input
                type="text"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase());
                  setError(null);
                }}
                placeholder="e.g. QZ-2026-CERT1"
                className="pl-11 h-12 text-sm sm:text-base font-mono uppercase tracking-wider border-[#E2E8F0] focus-visible:ring-[#2563EB]"
              />
            </div>
            <Button
              type="submit"
              variant="primary"
              className="h-12 px-6 flex items-center justify-center gap-2 text-sm font-semibold shrink-0"
            >
              <span>{t("Verify Credential", "क्रेडेंशियल सत्यापित करें")}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>

          {error && (
            <p className="text-xs text-red-600 font-medium">{error}</p>
          )}

          {/* Quick-test chips */}
          <div className="pt-2 flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#64748B] font-medium">
              {t("Try sample certificates:", "नमूना प्रमाणपत्र आज़माएं:")}
            </span>
            {SAMPLE_CODES.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => handleChipClick(sample)}
                className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-mono text-[#0F2A5C] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors"
              >
                <span>{sample}</span>
              </button>
            ))}
          </div>
        </form>
      </Card>

      {/* Feature Highlights Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <h3 className="text-sm font-bold text-[#0F2A5C]">
            {t("Tamper-Proof", "छेड़छाड़-मुक्त")}
          </h3>
          <p className="text-xs text-[#475569] leading-relaxed">
            {t(
              "Each credential is cryptographically logged and bound to an immutable attempt record.",
              "प्रत्येक क्रेडेंशियल क्रिप्टोग्राफिक रूप से लॉग किया जाता है और एक अपरिवर्तनीय प्रयास रिकॉर्ड से बंधा होता है।"
            )}
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#166534]">
            <Award className="h-5 w-5" />
          </div>
          <h3 className="text-sm font-bold text-[#0F2A5C]">
            {t("Partner Verified", "भागीदार सत्यापित")}
          </h3>
          <p className="text-xs text-[#475569] leading-relaxed">
            {t(
              "Certificates from verified organizations display official institution backing and seals.",
              "सत्यापित संगठनों के प्रमाणपत्र आधिकारिक संस्थान समर्थन और सील प्रदर्शित करते हैं।"
            )}
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
            <FileCheck className="h-5 w-5" />
          </div>
          <h3 className="text-sm font-bold text-[#0F2A5C]">
            {t("Instant PDF Export", "त्वरित पीडीएफ निर्यात")}
          </h3>
          <p className="text-xs text-[#475569] leading-relaxed">
            {t(
              "Download A4 landscape certificates with embedded QR codes and digital signatures anytime.",
              "एम्बेडेड क्यूआर कोड और डिजिटल हस्ताक्षर के साथ कभी भी ए4 लैंडस्केप प्रमाणपत्र डाउनलोड करें।"
            )}
          </p>
        </div>
      </div>

      <div className="mt-10 text-center">
        <Link
          href="/marketplace"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline"
        >
          <span>{t("Browse Quizzes to Earn Certificates", "प्रमाणपत्र प्राप्त करने के लिए क्विज़ देखें")}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
