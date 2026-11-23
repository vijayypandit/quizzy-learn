"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useLanguage } from "@/context/language-context";
import { useTheme } from "@/context/theme-context";
import { Button } from "@/components/ui/button";
import { Globe, Menu, X, LayoutDashboard, ShieldCheck, Award, Sun, Moon } from "lucide-react";

export function Header() {
  const { language, setLanguage, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#E2E8F0] dark:border-[#27272A] bg-white/95 dark:bg-[#09090B]/95 backdrop-blur supports-[backdrop-filter]:bg-white/60 dark:supports-[backdrop-filter]:bg-[#09090B]/70 transition-colors duration-300">
      <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between px-4 sm:px-6">
        {/* Left: Logo & Navigation */}
        <div className="flex items-center gap-8">
          <Link href="/" className="group flex items-center shrink-0" aria-label="Quiz Mania Home">
            <Image
              src="/logo.png"
              alt="Quiz Mania"
              width={160}
              height={34}
              priority
              className="h-8 sm:h-9 w-auto object-contain transition-transform group-hover:scale-105"
            />
            <span className="sr-only">Quiz Mania (Quizzy)</span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-6">
            <Link
              href="/marketplace"
              className="text-sm font-medium text-[#475569] dark:text-[#A1A1AA] hover:text-[#2563EB] dark:hover:text-[#FAFAFA] transition-colors"
            >
              {t("Marketplace", "मार्केटप्लेस")}
            </Link>
            <Link
              href="/create-quiz"
              className="text-sm font-medium text-[#475569] dark:text-[#A1A1AA] hover:text-[#2563EB] dark:hover:text-[#FAFAFA] transition-colors"
            >
              {t("Create Quiz", "क्विज़ बनाएं")}
            </Link>
            <Link
              href="/dashboard"
              className="text-sm font-medium text-[#475569] dark:text-[#A1A1AA] hover:text-[#2563EB] dark:hover:text-[#FAFAFA] transition-colors"
            >
              {t("Dashboard", "डैशबोर्ड")}
            </Link>
            <Link
              href="/organization/dashboard"
              className="text-sm font-medium text-[#475569] dark:text-[#A1A1AA] hover:text-[#2563EB] dark:hover:text-[#FAFAFA] transition-colors"
            >
              {t("Organizations", "संगठन")}
            </Link>
            <Link
              href="/verify"
              className="text-sm font-medium text-[#475569] dark:text-[#A1A1AA] hover:text-[#2563EB] dark:hover:text-[#FAFAFA] transition-colors"
            >
              {t("Verify", "सत्यापित करें")}
            </Link>
          </nav>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Dark / Light Mode Switcher - to the left of the Language switcher */}
          <button
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#18181B] text-[#475569] dark:text-[#A1A1AA] hover:bg-[#F8FAFC] dark:hover:bg-[#27272A] hover:text-[#F97316] dark:hover:text-[#F97316] transition-all"
            aria-label="Toggle dark/light theme"
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 text-[#F97316] transition-transform rotate-0" />
            ) : (
              <Moon className="h-4 w-4 text-[#475569] transition-transform rotate-0" />
            )}
          </button>

          {/* Language Switcher */}
          <button
            onClick={() => setLanguage(language === "en" ? "hi" : "en")}
            className="flex items-center gap-1.5 rounded-[10px] border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#18181B] px-3 py-1.5 text-sm text-[#475569] dark:text-[#A1A1AA] hover:bg-[#F8FAFC] dark:hover:bg-[#27272A] hover:text-[#2563EB] dark:hover:text-[#FAFAFA] transition-colors"
            aria-label="Toggle language"
          >
            <Globe className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" />
            <span className="hidden sm:inline">{language === "en" ? "English" : "अंग्रेज़ी"}</span>
            <span className="sm:hidden">{language === "en" ? "EN" : "HI"}</span>
          </button>

          {/* Sign In */}
          <Link href="/login" className="hidden sm:inline-flex">
            <Button size="sm" className="bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] text-white">
              {t("Sign in", "साइन इन")}
            </Button>
          </Link>

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#18181B] text-[#475569] dark:text-[#A1A1AA] hover:bg-[#F8FAFC] dark:hover:bg-[#27272A]"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#09090B] px-4 py-4 space-y-3 shadow-lg transition-colors">
          <nav className="flex flex-col gap-2">
            <Link
              href="/marketplace"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#475569] dark:text-[#A1A1AA] hover:bg-[#EFF6FF] dark:hover:bg-[#18181B] hover:text-[#2563EB] dark:hover:text-[#FAFAFA]"
            >
              {t("Marketplace", "मार्केटप्लेस")}
            </Link>
            <Link
              href="/create-quiz"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#475569] dark:text-[#A1A1AA] hover:bg-[#EFF6FF] dark:hover:bg-[#18181B] hover:text-[#2563EB] dark:hover:text-[#FAFAFA]"
            >
              {t("Create Quiz", "क्विज़ बनाएं")}
            </Link>
            <Link
              href="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#475569] dark:text-[#A1A1AA] hover:bg-[#EFF6FF] dark:hover:bg-[#18181B] hover:text-[#2563EB] dark:hover:text-[#FAFAFA]"
            >
              <LayoutDashboard className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" />
              {t("Learner Dashboard", "लर्नर डैशबोर्ड")}
            </Link>
            <Link
              href="/organization/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#475569] dark:text-[#A1A1AA] hover:bg-[#EFF6FF] dark:hover:bg-[#18181B] hover:text-[#2563EB] dark:hover:text-[#FAFAFA]"
            >
              {t("Organization Dashboard", "संगठन डैशबोर्ड")}
            </Link>
            <Link
              href="/verify"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#475569] dark:text-[#A1A1AA] hover:bg-[#EFF6FF] dark:hover:bg-[#18181B] hover:text-[#2563EB] dark:hover:text-[#FAFAFA]"
            >
              <Award className="h-4 w-4 text-[#166534] dark:text-emerald-400" />
              {t("Verify Certificate", "प्रमाणपत्र सत्यापित करें")}
            </Link>
            <Link
              href="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#475569] dark:text-[#A1A1AA] hover:bg-[#EFF6FF] dark:hover:bg-[#18181B] hover:text-[#2563EB] dark:hover:text-[#FAFAFA]"
            >
              <ShieldCheck className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" />
              {t("Admin Console", "व्यवस्थापक कंसोल")}
            </Link>
          </nav>

          <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#27272A]">
            <Link href="/login" onClick={() => setMobileMenuOpen(false)} className="w-full">
              <Button size="sm" className="w-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white">
                {t("Sign in", "साइन इन")}
              </Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
