"use client";

import Link from "next/link";
import Image from "next/image";
import { Mail } from "lucide-react";
import { useLanguage } from "@/context/language-context";

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#09090B] transition-colors duration-300">
      <div className="mx-auto max-w-[1120px] px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center" aria-label="Quiz Mania Home">
              <Image
                src="/logo.png"
                alt="Quiz Mania"
                width={135}
                height={30}
                className="h-7 sm:h-8 w-auto object-contain"
              />
              <span className="sr-only">Quiz Mania (Quizzy)</span>
            </Link>
            <p className="text-sm text-[#475569] dark:text-[#A1A1AA] leading-relaxed">
              {t(
                "Learn something. Prove what you know. Keep growing.",
                "कुछ सीखें। जो जानते हैं उसे साबित करें। बढ़ते रहें।"
              )}
            </p>
          </div>

          {/* Platform */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-[#0F2A5C] dark:text-[#FAFAFA]">
              {t("Platform", "प्लेटफ़ॉर्म")}
            </h4>
            <nav className="flex flex-col gap-2">
              <Link
                href="/marketplace"
                className="text-sm text-[#475569] dark:text-[#A1A1AA] hover:text-[#2563EB] dark:hover:text-[#FAFAFA] transition-colors"
              >
                {t("Marketplace", "मार्केटप्लेस")}
              </Link>
              <Link
                href="/create-quiz"
                className="text-sm text-[#475569] dark:text-[#A1A1AA] hover:text-[#2563EB] dark:hover:text-[#FAFAFA] transition-colors"
              >
                {t("Create Quiz", "क्विज़ बनाएं")}
              </Link>
              <Link
                href="/dashboard"
                className="text-sm text-[#475569] dark:text-[#A1A1AA] hover:text-[#2563EB] dark:hover:text-[#FAFAFA] transition-colors"
              >
                {t("Learner Dashboard", "लर्नर डैशबोर्ड")}
              </Link>
              <Link
                href="/login"
                className="text-sm text-[#475569] dark:text-[#A1A1AA] hover:text-[#2563EB] dark:hover:text-[#FAFAFA] transition-colors"
              >
                {t("Sign in", "साइन इन")}
              </Link>
            </nav>
          </div>

          {/* Resources & Partners */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-[#0F2A5C] dark:text-[#FAFAFA]">
              {t("Organizations", "संगठन")}
            </h4>
            <nav className="flex flex-col gap-2">
              <Link
                href="/organization/register"
                className="text-sm text-[#475569] dark:text-[#A1A1AA] hover:text-[#2563EB] dark:hover:text-[#FAFAFA] transition-colors"
              >
                {t("Register Organization", "संगठन पंजीकरण")}
              </Link>
              <Link
                href="/dashboard"
                className="text-sm text-[#475569] dark:text-[#A1A1AA] hover:text-[#2563EB] dark:hover:text-[#FAFAFA] transition-colors"
              >
                {t("Teacher / Student Dashboard", "शिक्षक / छात्र डैशबोर्ड")}
              </Link>
              <Link
                href="/admin"
                className="text-sm text-[#475569] dark:text-[#A1A1AA] hover:text-[#2563EB] dark:hover:text-[#FAFAFA] transition-colors"
              >
                {t("Admin Console", "व्यवस्थापक कंसोल")}
              </Link>
            </nav>
          </div>

          {/* Legal & Support */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-[#0F2A5C] dark:text-[#FAFAFA]">
              {t("Support & Legal", "सहायता एवं कानूनी")}
            </h4>
            <nav className="flex flex-col gap-2">
              <a
                href="mailto:support@quizmania.com"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2563EB] dark:text-blue-400 hover:underline"
              >
                <Mail className="h-3.5 w-3.5 shrink-0" />
                <span>support@quizmania.com</span>
              </a>
              <span className="text-sm text-[#475569] dark:text-[#A1A1AA]">
                {t("Privacy Policy", "गोपनीयता नीति")}
              </span>
              <span className="text-sm text-[#475569] dark:text-[#A1A1AA]">
                {t("Terms of Service", "सेवा की शर्तें")}
              </span>
            </nav>
          </div>
        </div>

        <div className="mt-8 border-t border-[#E2E8F0] dark:border-[#27272A] pt-6 text-center">
          <p className="text-sm text-[#475569] dark:text-[#A1A1AA]">
            © {new Date().getFullYear()} Quiz Mania. {t("All rights reserved.", "सर्वाधिकार सुरक्षित।")}
          </p>
        </div>
      </div>
    </footer>
  );
}
