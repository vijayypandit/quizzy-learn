"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, usePathname } from "next/navigation";
import { useLanguage } from "@/context/language-context";
import { useTheme } from "@/context/theme-context";
import { Button } from "@/components/ui/button";
import { Globe, Menu, X, LayoutDashboard, ShieldCheck, Sun, Moon, LogOut, UserCheck } from "lucide-react";

interface HeaderUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

function formatRoleLabel(role: string): string {
  if (role === "SUPER_ADMIN") return "Admin";
  if (role === "CREATOR") return "Teacher";
  return "Student";
}

export function Header() {
  const { language, setLanguage, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<HeaderUser | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  const loadUser = useCallback(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((d) => setCurrentUser(d.user || null))
      .catch(() => setCurrentUser(null));
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser, pathname]);

  useEffect(() => {
    const handler = () => loadUser();
    window.addEventListener("qm-auth-changed", handler);
    return () => window.removeEventListener("qm-auth-changed", handler);
  }, [loadUser]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setCurrentUser(null);
    setMobileMenuOpen(false);
    window.dispatchEvent(new Event("qm-auth-changed"));
    router.push("/");
    router.refresh();
  };

  const isTeacherOrAdmin =
    currentUser?.role === "CREATOR" ||
    currentUser?.role === "SUPER_ADMIN";
  const isAdmin = currentUser?.role === "SUPER_ADMIN";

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

          {/* Desktop Navigation Links (Role-aware) */}
          <nav className="hidden md:flex items-center gap-6">
            <Link
              href="/marketplace"
              className="text-sm font-medium text-[#475569] dark:text-[#A1A1AA] hover:text-[#2563EB] dark:hover:text-[#FAFAFA] transition-colors"
            >
              {t("Marketplace", "मार्केटप्लेस")}
            </Link>
            {isTeacherOrAdmin && (
              <Link
                href="/create-quiz"
                className="text-sm font-medium text-[#475569] dark:text-[#A1A1AA] hover:text-[#2563EB] dark:hover:text-[#FAFAFA] transition-colors"
              >
                {t("Create Quiz", "क्विज़ बनाएं")}
              </Link>
            )}
            <Link
              href="/dashboard"
              className="text-sm font-medium text-[#475569] dark:text-[#A1A1AA] hover:text-[#2563EB] dark:hover:text-[#FAFAFA] transition-colors"
            >
              {currentUser?.role === "LEARNER"
                ? t("My Progress", "मेरी प्रगति")
                : t("Dashboard", "डैशबोर्ड")}
            </Link>
            {isAdmin && (
              <Link
                href="/admin"
                className="text-sm font-medium text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 transition-colors"
              >
                {t("Admin", "एडमिन")}
              </Link>
            )}
          </nav>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Dark / Light Mode Switcher - to the left of the Language switcher */}
          <button
            id="theme-toggle-btn"
            name="themeToggle"
            type="button"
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
            id="language-toggle-btn"
            name="languageToggle"
            type="button"
            onClick={() => setLanguage(language === "en" ? "hi" : "en")}
            className="flex items-center gap-1.5 rounded-[10px] border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#18181B] px-3 py-1.5 text-sm text-[#475569] dark:text-[#A1A1AA] hover:bg-[#F8FAFC] dark:hover:bg-[#27272A] hover:text-[#2563EB] dark:hover:text-[#FAFAFA] transition-colors"
            aria-label="Toggle language"
          >
            <Globe className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" />
            <span className="hidden sm:inline">{language === "en" ? "English" : "नेपाली"}</span>
            <span className="sm:hidden">{language === "en" ? "EN" : "NE"}</span>
          </button>

          {/* Auth Status / Sign In */}
          {currentUser ? (
            <div className="hidden sm:flex items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-[10px] border border-[#E2E8F0] dark:border-[#27272A] bg-[#F8FAFC] dark:bg-[#18181B] px-2.5 py-1.5 text-xs">
                <UserCheck className="h-3.5 w-3.5 text-[#2563EB] dark:text-[#60A5FA]" />
                <span className="font-semibold text-[#0F2A5C] dark:text-[#FAFAFA] max-w-[110px] truncate">
                  {currentUser.name}
                </span>
                <span className="rounded-full bg-[#EFF6FF] dark:bg-blue-950/60 px-1.5 py-0.5 text-[10px] font-bold text-[#2563EB] dark:text-blue-300">
                  {formatRoleLabel(currentUser.role)}
                </span>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={handleLogout}
                className="h-9 px-2.5 text-xs"
                title={t("Sign out", "साइन आउट")}
              >
                <LogOut className="h-3.5 w-3.5 mr-1" />
                {t("Sign out", "साइन आउट")}
              </Button>
            </div>
          ) : (
            <Link href="/login" className="hidden sm:inline-flex">
              <Button size="sm" className="bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] text-white">
                {t("Sign in", "साइन इन")}
              </Button>
            </Link>
          )}

          {/* Mobile menu toggle */}
          <button
            id="mobile-menu-toggle-btn"
            name="mobileMenuToggle"
            type="button"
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
            {isTeacherOrAdmin && (
              <Link
                href="/create-quiz"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#475569] dark:text-[#A1A1AA] hover:bg-[#EFF6FF] dark:hover:bg-[#18181B] hover:text-[#2563EB] dark:hover:text-[#FAFAFA]"
              >
                {t("Create Quiz", "क्विज़ बनाएं")}
              </Link>
            )}
            <Link
              href="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#475569] dark:text-[#A1A1AA] hover:bg-[#EFF6FF] dark:hover:bg-[#18181B] hover:text-[#2563EB] dark:hover:text-[#FAFAFA]"
            >
              <LayoutDashboard className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" />
              {currentUser?.role === "LEARNER"
                ? t("My Progress", "मेरी प्रगति")
                : t("Dashboard", "डैशबोर्ड")}
            </Link>
            {isAdmin && (
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#475569] dark:text-[#A1A1AA] hover:bg-[#EFF6FF] dark:hover:bg-[#18181B] hover:text-[#2563EB] dark:hover:text-[#FAFAFA]"
              >
                <ShieldCheck className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" />
                {t("Admin Console", "व्यवस्थापक कंसोल")}
              </Link>
            )}
          </nav>

          <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#27272A]">
            {currentUser ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between px-3 py-1.5 text-xs text-[#475569] dark:text-[#A1A1AA]">
                  <span className="font-semibold text-[#0F2A5C] dark:text-[#FAFAFA]">{currentUser.name}</span>
                  <span className="rounded-full bg-[#EFF6FF] dark:bg-blue-950/60 px-2 py-0.5 text-[10px] font-bold text-[#2563EB] dark:text-blue-300">
                    {formatRoleLabel(currentUser.role)}
                  </span>
                </div>
                <Button size="sm" variant="outline" onClick={handleLogout} className="w-full">
                  <LogOut className="h-3.5 w-3.5 mr-1.5" />
                  {t("Sign out", "साइन आउट")}
                </Button>
              </div>
            ) : (
              <Link href="/login" onClick={() => setMobileMenuOpen(false)} className="w-full">
                <Button size="sm" className="w-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white">
                  {t("Sign in", "साइन इन")}
                </Button>
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
