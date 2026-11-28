"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { QRCodeSVG } from "qrcode.react";
import {
  Award,
  CheckCircle2,
  Share2,
  Check,
  Printer,
  ShieldCheck,
  ArrowLeft,
  ExternalLink,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useLanguage } from "@/context/language-context";
import { useToast } from "@/context/toast-context";
import { CertificateRecord } from "@/lib/data/db";
import { formatQuizDate } from "@/lib/utils/date";

// Dynamically import PDF download button to avoid SSR canvas/window dependencies
const CertificateDownloadButton = dynamic(
  () =>
    import("@/components/certificate/certificate-pdf").then(
      (mod) => mod.CertificateDownloadButton
    ),
  {
    ssr: false,
    loading: () => (
      <Button variant="primary" size="sm" disabled className="flex items-center gap-1.5">
        <Award className="h-4 w-4" />
        <span>Loading PDF...</span>
      </Button>
    ),
  }
);

export default function CertificatePage({
  params,
}: {
  params: { id: string };
}) {
  const { t } = useLanguage();
  const { toast } = useToast();

  const [certificate, setCertificate] = useState<CertificateRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);

  const idOrCode = params.id;

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }

    async function fetchCertificate() {
      try {
        const res = await fetch(`/api/certificates/${idOrCode}`);
        if (!res.ok) {
          throw new Error("Certificate not found");
        }
        const data = await res.json();
        setCertificate(data.certificate);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to load certificate";
        setError(msg);
      } finally {
        setLoading(false);
      }
    }

    fetchCertificate();
  }, [idOrCode]);

  const handleShare = async () => {
    if (typeof window === "undefined") return;
    const url = window.location.href;
    let success = false;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        success = true;
      }
    } catch {
      success = false;
    }

    if (!success && typeof document !== "undefined") {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = url;
        textarea.style.position = "fixed";
        textarea.style.left = "-9999px";
        document.body.appendChild(textarea);
        textarea.select();
        success = document.execCommand("copy");
        document.body.removeChild(textarea);
      } catch {
        success = false;
      }
    }

    if (success) {
      setCopied(true);
      toast(t("Certificate link copied to clipboard!", "प्रमाणपत्र लिंक क्लिपबोर्ड पर कॉपी किया गया!"));
      setTimeout(() => setCopied(false), 2200);
    } else {
      window.prompt(t("Copy certificate link:", "प्रमाणपत्र लिंक कॉपी करें:"), url);
      toast(t("Certificate link copied to clipboard!", "प्रमाणपत्र लिंक क्लिपबोर्ड पर कॉपी किया गया!"));
    }
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1120px] px-4 py-24 text-center">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-[#2563EB] border-r-transparent"></div>
        <p className="mt-3 text-sm text-[#475569]">{t("Loading certificate...", "प्रमाणपत्र लोड किया जा रहा है...")}</p>
      </div>
    );
  }

  if (error || !certificate) {
    return (
      <div className="mx-auto max-w-[500px] px-4 py-24 text-center">
        <Card className="p-8">
          <AlertCircle className="h-10 w-10 text-red-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-[#0F2A5C] mb-2">
            {t("Certificate Not Found", "प्रमाणपत्र नहीं मिला")}
          </h2>
          <p className="text-xs text-[#64748B] mb-6">
            {error || t("No official certificate record was found for this identifier.", "इस पहचानकर्ता के लिए कोई आधिकारिक प्रमाणपत्र रिकॉर्ड नहीं मिला।")}
          </p>
          <Link href="/marketplace">
            <Button variant="primary">{t("Explore Marketplace", "मार्केटप्लेस देखें")}</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const verifyUrl = `${origin || "https://quizzylearn.com"}/verify/${certificate.certificateCode}`;

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-8 sm:py-12 print:bg-white print:p-0">
      <div className="mx-auto max-w-[1050px] px-4 sm:px-6 space-y-6 print:max-w-none print:p-0">
        {/* Navigation & Controls Bar (Hidden in print) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 print:hidden">
          <Link
            href="/dashboard?tab=certificates"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#2563EB] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t("Back to Certificates", "प्रमाणपत्रों पर वापस")}</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {/* Share Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleShare}
              className="flex items-center gap-1.5 text-xs transition-all hover:scale-105 active:scale-95"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-500 animate-in zoom-in-50" />
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{t("Copied!", "कॉपी!")}</span>
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" />
                  <span>{t("Share", "साझा करें")}</span>
                </>
              )}
            </Button>

            {/* Print Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrint}
              className="flex items-center gap-1.5 text-xs"
            >
              <Printer className="h-4 w-4" />
              <span>{t("Print / Save PDF", "प्रिंट / सेव")}</span>
            </Button>

            {/* PDF Download Button via @react-pdf/renderer */}
            <CertificateDownloadButton
              data={{
                recipientName: certificate.recipientName,
                quizTitle: certificate.quizTitle,
                organizationName: certificate.organizationName,
                score: certificate.score,
                total: certificate.total,
                percentage: certificate.percentage,
                certificateCode: certificate.certificateCode,
                issuedAt: certificate.issuedAt,
              }}
            />

            {/* Verify Link */}
            <Link href={`/verify/${certificate.certificateCode}`} target="_blank">
              <Button variant="secondary" size="sm" className="flex items-center gap-1.5 text-xs">
                <ShieldCheck className="h-4 w-4 text-[#2563EB]" />
                <span>{t("Verify", "सत्यापित करें")}</span>
                <ExternalLink className="h-3 w-3" />
              </Button>
            </Link>
          </div>
        </div>

        {/* UDEMY-STYLE A4 LANDSCAPE CERTIFICATE */}
        <div className="print-certificate-container flex justify-center">
          <div className="relative w-full max-w-[960px] aspect-[1.414/1] min-h-[580px] bg-white text-[#0F2A5C] shadow-2xl rounded-xl overflow-hidden p-6 sm:p-10 border-4 border-[#D97706] flex flex-col justify-between print:border-none print:shadow-none print:w-full print:h-screen print:p-8">
            {/* Inner Gold Framing */}
            <div className="absolute inset-3 sm:inset-4 border-2 border-[#F59E0B] pointer-events-none rounded-lg" />
            <div className="absolute inset-4 sm:inset-5 border border-[#FEF3C7] pointer-events-none rounded-md" />

            {/* Ornate Corner Elements */}
            <div className="absolute top-6 left-6 w-8 h-8 border-t-2 border-l-2 border-[#D97706] pointer-events-none" />
            <div className="absolute top-6 right-6 w-8 h-8 border-t-2 border-r-2 border-[#D97706] pointer-events-none" />
            <div className="absolute bottom-6 left-6 w-8 h-8 border-b-2 border-l-2 border-[#D97706] pointer-events-none" />
            <div className="absolute bottom-6 right-6 w-8 h-8 border-b-2 border-r-2 border-[#D97706] pointer-events-none" />

            {/* CERTIFICATE HEADER */}
            <div className="relative z-10 flex items-center justify-between pt-2 px-4 sm:px-6 border-b border-[#E2E8F0]/80 pb-4">
              {/* Logo Quiz Mania with checkmark */}
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2563EB] text-white shadow-sm">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-xl sm:text-2xl font-black tracking-tight text-[#0F2A5C] block leading-none">
                    Quiz Mania
                  </span>
                  <span className="text-[10px] tracking-wider uppercase text-[#64748B] font-semibold">
                    Assessment &amp; Certification Platform
                  </span>
                </div>
              </div>

              {/* Organization Partner */}
              <div className="text-right flex items-center gap-2">
                <div>
                  <span className="text-xs sm:text-sm font-bold text-[#0F2A5C] block">
                    {certificate.organizationName || "Vijay Classes"}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#166534] bg-[#DCFCE7] px-2 py-0.5 rounded-full">
                    <ShieldCheck className="h-3 w-3" />
                    <span>Verified Academic Partner</span>
                  </span>
                </div>
              </div>
            </div>

            {/* CERTIFICATE BODY (Udemy-Style) */}
            <div className="relative z-10 flex flex-col items-center justify-center text-center py-4 px-4 sm:px-8 space-y-3 sm:space-y-4">
              {/* Certificate of Completion Header */}
              <div>
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-widest text-[#0F2A5C] uppercase">
                  Certificate of Completion
                </h1>
                <div className="mx-auto mt-2 h-1 w-28 bg-gradient-to-r from-transparent via-[#F59E0B] to-transparent" />
              </div>

              {/* Presentation Subtext */}
              <p className="text-xs sm:text-sm text-[#475569] font-medium tracking-wide">
                {t(
                  "This certificate is proudly presented to",
                  "यह प्रमाणपत्र गर्वपूर्वक प्रदान किया जाता है"
                )}
              </p>

              {/* Recipient Full Name */}
              <div className="py-1">
                <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0F2A5C] underline decoration-[#F59E0B] decoration-2 underline-offset-8">
                  {certificate.recipientName}
                </h2>
              </div>

              {/* Course & Completion Details */}
              <p className="max-w-2xl text-xs sm:text-sm text-[#334155] leading-relaxed">
                {t("For successfully completing", "सफलतापूर्वक पूर्ण करने के लिए")}{" "}
                <strong className="text-[#0F2A5C] font-bold">
                  &ldquo;{certificate.quizTitle}&rdquo;
                </strong>{" "}
                {t("with a proficiency score of", "प्राप्त दक्षता स्कोर")}{" "}
                <span className="font-bold text-[#166534]">
                  {certificate.percentage}% ({certificate.score}/{certificate.total})
                </span>{" "}
                {t("on", "दिनांक")}{" "}
                <strong className="text-[#0F2A5C]">
                  {formatQuizDate(certificate.issuedAt)}
                </strong>
                .
              </p>
            </div>

            {/* CERTIFICATE FOOTER */}
            <div className="relative z-10 flex items-end justify-between px-4 sm:px-6 pt-4 border-t border-[#E2E8F0]/80">
              {/* Left: Certificate ID & Verification */}
              <div className="text-left space-y-1">
                <div className="text-[10px] sm:text-xs text-[#64748B]">
                  <span>Certificate ID: </span>
                  <strong className="font-mono text-[#0F2A5C] font-bold text-xs sm:text-sm">
                    {certificate.certificateCode}
                  </strong>
                </div>
                <p className="text-[10px] text-[#64748B] max-w-[200px] sm:max-w-xs truncate">
                  Verify: {verifyUrl}
                </p>
              </div>

              {/* Center: Live QR Code linking to verification */}
              <div className="flex flex-col items-center">
                <div className="bg-white p-1.5 rounded-lg border border-[#E2E8F0] shadow-sm">
                  <QRCodeSVG
                    value={verifyUrl}
                    size={72}
                    level="M"
                    includeMargin={false}
                  />
                </div>
                <span className="text-[9px] text-[#64748B] mt-1 font-semibold uppercase tracking-wider">
                  Scan to Verify
                </span>
              </div>

              {/* Right: Signature */}
              <div className="text-right space-y-1">
                <div className="w-32 sm:w-44 border-b-2 border-[#0F2A5C] pb-1 text-center font-serif italic text-base sm:text-lg text-[#0F2A5C]">
                  Director Academics
                </div>
                <div className="text-[10px] sm:text-xs font-bold text-[#0F2A5C]">
                  Authorized Signature
                </div>
                <div className="text-[9px] text-[#64748B]">
                  {certificate.organizationName || "Quiz Mania"} &amp; Quiz Mania
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
