import Link from "next/link";
import { ShieldCheck, ArrowLeft, Mail } from "lucide-react";

export const metadata = {
  title: "Privacy Policy | Quiz Mania",
  description: "Privacy Policy for Quiz Mania Assessment & Certification Platform.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-[860px] px-4 sm:px-6 py-12 space-y-8">
      <div className="space-y-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Home
        </Link>
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40 text-[#2563EB]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F2A5C] dark:text-[#FAFAFA]">
              Privacy Policy
            </h1>
            <p className="text-xs text-[#64748B] dark:text-[#A1A1AA]">
              Effective Date: November 27, 2026 • Quiz Mania Assessment &amp; Certification Platform
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#27272A] bg-white dark:bg-[#121215] p-6 sm:p-8 space-y-6 text-sm text-[#475569] dark:text-[#A1A1AA] leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
            1. Information We Collect
          </h2>
          <p>
            When you create an account or participate in assessments on Quiz Mania, we collect
            information necessary to operate our educational and certification services:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Account &amp; Profile Details:</strong> Name, email address, role (Student,
              Teacher/Institute, or Administrator), and optional institute name/purpose.
            </li>
            <li>
              <strong>Authentication Data:</strong> Credentials managed securely via Supabase
              Authentication (email/password or Google OAuth sign-in). We never store raw Google
              passwords.
            </li>
            <li>
              <strong>Assessment &amp; Certification Records:</strong> Quiz submissions, selected
              answers, scores, completion times, performance analytics, and issued certificate codes.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
            2. How We Use Your Information
          </h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>To authenticate users, enforce role-based permissions, and secure exam sessions.</li>
            <li>To grade quiz attempts accurately, display question-by-question reviews, and generate performance analytics.</li>
            <li>To issue verifiable completion certificates and allow public verification via certificate codes.</li>
            <li>To send essential transactional emails (account verification, password recovery, and review updates).</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
            3. Data Protection &amp; Access Controls
          </h2>
          <p>
            We protect your data using HTTP-only signed session cookies, HMAC-signed report URLs,
            PostgreSQL Row-Level Security (RLS) policies, and strict backend authorization checks so
            students can only access their own attempt reports, while teachers/institutes only access
            analytics for assessments they own.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
            4. Data Retention &amp; Your Rights
          </h2>
          <p>
            We retain your account and assessment records while your account remains active or as
            needed to keep issued certificates verifiable. You may request access, correction, or
            deletion of your account data at any time by contacting our support team.
          </p>
        </section>

        <section className="space-y-2 pt-2 border-t border-[#E2E8F0] dark:border-[#27272A]">
          <h2 className="text-base font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
            5. Contact Us
          </h2>
          <p className="flex items-center gap-2">
            <span>For privacy inquiries or data requests, contact:</span>
            <a
              href="mailto:support@quizmania.com"
              className="inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:underline"
            >
              <Mail className="h-3.5 w-3.5" />
              support@quizmania.com
            </a>
          </p>
        </section>
      </div>
    </div>
  );
}
