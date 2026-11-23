"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  XCircle,
  ArrowRight,
  ShieldCheck,
  User,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useLanguage } from "@/context/language-context";
import { formatQuizDate } from "@/lib/utils/date";

interface VerifiedCertificate {
  id: string;
  recipientName: string;
  quizTitle: string;
  organizationName?: string;
  score: number;
  total: number;
  percentage: number;
  certificateCode: string;
  issuedAt: string;
}

export default function VerifyCertificatePage({
  params,
}: {
  params: { code: string };
}) {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [isValid, setIsValid] = useState<boolean | null>(null);
  const [cert, setCert] = useState<VerifiedCertificate | null>(null);
  const [message, setMessage] = useState<string>("");

  const code = params.code;

  useEffect(() => {
    async function verify() {
      try {
        const res = await fetch(`/api/verify/${code}`);
        const data = await res.json();
        if (data.valid && data.certificate) {
          setIsValid(true);
          setCert(data.certificate);
        } else {
          setIsValid(false);
          setMessage(data.message || "Invalid certificate code");
        }
      } catch {
        setIsValid(false);
        setMessage("Verification network error");
      } finally {
        setLoading(false);
      }
    }

    verify();
  }, [code]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[600px] px-4 py-24 text-center">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-[#2563EB] border-r-transparent"></div>
        <p className="mt-3 text-sm text-[#475569]">{t("Verifying certificate authenticity...", "प्रमाणपत्र प्रामाणिकता की पुष्टि की जा रही है...")}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[650px] px-4 py-16">
      <Card className="p-8 sm:p-10 bg-white border border-[#E2E8F0] rounded-2xl shadow-sm text-center">
        {isValid && cert ? (
          <div className="space-y-6">
            {/* Valid Badge */}
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#DCFCE7] text-[#166534] mx-auto shadow-sm">
              <ShieldCheck className="h-9 w-9" />
            </div>

            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-4 py-1 text-xs font-bold text-[#166534] mb-2 uppercase tracking-wide">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{t("VALID CERTIFICATE", "प्रमाणित वैध प्रमाणपत्र")}</span>
              </span>
              <h1 className="text-2xl font-bold text-[#0F2A5C]">
                {t("Official Quiz Mania Credential", "आधिकारिक Quiz Mania क्रेडेंशियल")}
              </h1>
              <p className="text-xs text-[#64748B] mt-1 font-mono">
                {t("Certificate ID:", "प्रमाणपत्र संख्या:")} <strong>{cert.certificateCode}</strong>
              </p>
            </div>

            {/* Credential Details */}
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-left space-y-3 text-xs sm:text-sm">
              <div className="flex items-center gap-3">
                <User className="h-4 w-4 text-[#2563EB] shrink-0" />
                <div>
                  <span className="text-[#64748B] text-xs block">{t("Issued To:", "जारी किया गया:")}</span>
                  <strong className="text-[#0F2A5C] text-sm sm:text-base">{cert.recipientName}</strong>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2 border-t border-[#E2E8F0]">
                <BookOpen className="h-4 w-4 text-[#2563EB] shrink-0" />
                <div>
                  <span className="text-[#64748B] text-xs block">{t("Quiz Examination:", "प्रश्नोत्तरी परीक्षा:")}</span>
                  <strong className="text-[#0F2A5C]">{cert.quizTitle}</strong>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#E2E8F0]">
                <div>
                  <span className="text-[#64748B] text-xs block">{t("Score Achieved:", "प्राप्त अंक:")}</span>
                  <strong className="text-[#166534]">
                    {cert.score} / {cert.total} ({cert.percentage}%)
                  </strong>
                </div>
                <div>
                  <span className="text-[#64748B] text-xs block">{t("Issue Date:", "जारी करने की तिथि:")}</span>
                  <strong className="text-[#0F2A5C]">{formatQuizDate(cert.issuedAt)}</strong>
                </div>
              </div>

              {cert.organizationName && (
                <div className="pt-2 border-t border-[#E2E8F0]">
                  <span className="text-[#64748B] text-xs block">{t("Partner Organization:", "पार्टनर संगठन:")}</span>
                  <strong className="text-[#0F2A5C]">{cert.organizationName}</strong>
                </div>
              )}
            </div>

            <div className="pt-2 flex justify-center">
              <Link href={`/certificate/${cert.certificateCode}`}>
                <Button variant="primary" size="sm">
                  <span>{t("View Full Certificate", "पूर्ण प्रमाणपत्र देखें")}</span>
                  <ArrowRight className="h-4 w-4 ml-1.5" />
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Invalid Badge */}
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100 text-red-600 mx-auto">
              <XCircle className="h-9 w-9" />
            </div>

            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-4 py-1 text-xs font-bold text-red-700 mb-2 uppercase tracking-wide">
                <XCircle className="h-3.5 w-3.5" />
                <span>{t("INVALID CERTIFICATE", "अमान्य प्रमाणपत्र")}</span>
              </span>
              <h1 className="text-2xl font-bold text-[#0F2A5C]">
                {t("Credential Verification Failed", "क्रेडेंशियल सत्यापन विफल")}
              </h1>
              <p className="text-xs text-red-600 mt-1 font-mono">
                {t("Code Checked:", "जाँचा गया कोड:")} <strong>{code}</strong>
              </p>
            </div>

            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
              {message || t("This certificate code does not exist in the official Quiz Mania registry. Please check the code or contact the organization.", "यह प्रमाणपत्र कोड आधिकारिक Quiz Mania रजिस्ट्री में मौजूद नहीं है।")}
            </p>

            <div className="pt-2">
              <Link href="/marketplace">
                <Button variant="primary">{t("Back to Marketplace", "मार्केटप्लेस पर वापस")}</Button>
              </Link>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
