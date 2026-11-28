import Link from "next/link";
import { FileText, ArrowLeft, Mail } from "lucide-react";

export const metadata = {
  title: "Terms of Service | Quiz Mania",
  description: "Terms of Service for Quiz Mania Assessment & Certification Platform.",
};

export default function TermsOfServicePage() {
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
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 dark:bg-orange-950/40 text-[#F97316]">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F2A5C] dark:text-[#FAFAFA]">
              Terms of Service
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
            1. Acceptance of Terms
          </h2>
          <p>
            By accessing or using Quiz Mania, you agree to be bound by these Terms of Service and our{" "}
            <Link href="/privacy-policy" className="text-[#2563EB] font-semibold hover:underline">
              Privacy Policy
            </Link>
            . If you do not agree, please discontinue use of the platform.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
            2. User Accounts &amp; Roles
          </h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Students:</strong> May browse published quizzes, submit examination attempts,
              review performance reports, and earn eligible certificates.
            </li>
            <li>
              <strong>Teachers / Institutes:</strong> May create and manage assessments (as Unlisted
              Drafts or Published quizzes subject to platform approval) and view participation reports
              for their own quizzes.
            </li>
            <li>
              <strong>Administrators:</strong> Oversee quiz approvals, user/institute status, and
              platform compliance.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
            3. Examination Integrity &amp; Acceptable Use
          </h2>
          <p>
            Users agree not to tamper with quiz timers, attempt to access unauthorized reports or
            administrative endpoints, submit automated/spam traffic, or upload unlawful, misleading,
            or copyrighted content without authorization.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
            4. Certificates &amp; Verification
          </h2>
          <p>
            Certificates are issued solely for passed attempts on certificate-enabled quizzes. Each
            certificate includes a unique verification code that third parties may validate on our
            public verification page. Misrepresentation or alteration of certificates is strictly
            prohibited.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
            5. Account Suspension &amp; Termination
          </h2>
          <p>
            Quiz Mania reserves the right to suspend or terminate accounts that violate these terms,
            compromise platform security, or abuse examination workflows.
          </p>
        </section>

        <section className="space-y-2 pt-2 border-t border-[#E2E8F0] dark:border-[#27272A]">
          <h2 className="text-base font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
            6. Contact Information
          </h2>
          <p className="flex items-center gap-2">
            <span>Questions regarding these Terms may be sent to:</span>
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
