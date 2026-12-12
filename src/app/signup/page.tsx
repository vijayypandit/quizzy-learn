"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, GraduationCap } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [registerAsInstitute, setRegisterAsInstitute] = useState(false);
  const [organizationName, setOrganizationName] = useState("");
  const [organizationPurpose, setOrganizationPurpose] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [needsEmailCheck, setNeedsEmailCheck] = useState(false);
  const [needsOrganizationApproval, setNeedsOrganizationApproval] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (registerAsInstitute && !organizationName.trim()) {
      setError("Please enter your Organization / Institute Name.");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          registerAsInstitute,
          organizationName,
          organizationPurpose,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create account");
        setLoading(false);
        return;
      }

      setNeedsOrganizationApproval(Boolean(data.organizationPendingApproval));
      if (data.requiresEmailVerification) {
        setNeedsEmailCheck(true);
        setLoading(false);
        return;
      }

      if (data.organizationPendingApproval) {
        setNeedsOrganizationApproval(true);
        window.dispatchEvent(new Event("qm-auth-changed"));
        setLoading(false);
        return;
      }

      window.dispatchEvent(new Event("qm-auth-changed"));
      router.replace(registerAsInstitute ? "/dashboard" : "/");
      router.refresh();
    } catch {
      setError("Network error while creating account. Please try again.");
      setLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    if (!isSupabaseConfigured()) {
      setError("Google authentication requires live Supabase credentials in .env.");
      return;
    }
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?redirectTo=/dashboard`,
      },
    });
  };

  if (needsEmailCheck) {
    return (
      <div className="mx-auto max-w-[420px] px-4 py-16">
        <Card>
          <CardContent className="p-6 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#DCFCE7]">
              <svg
                className="h-6 w-6 text-[#166534]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <h2 className="text-lg font-bold text-[#0F2A5C] dark:text-[#FAFAFA] mb-2">
              Check your email
            </h2>
            <p className="text-sm text-[#475569] dark:text-[#A1A1AA] mb-4">
              We&apos;ve sent a verification link to <strong>{email}</strong>.
              Please verify your email to continue.
            </p>
            {needsOrganizationApproval && (
              <p className="text-sm text-amber-700 dark:text-amber-300 mb-4">
                Your institute application will be reviewed after you verify your email. Creator access is enabled only after approval.
              </p>
            )}
            <Link href="/login">
              <Button variant="primary">Go to Sign in</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (needsOrganizationApproval) {
    return (
      <div className="mx-auto max-w-[420px] px-4 py-16">
        <Card>
          <CardContent className="p-6 text-center">
            <Building2 className="mx-auto mb-4 h-10 w-10 text-amber-600" />
            <h2 className="mb-2 text-lg font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
              Institute application submitted
            </h2>
            <p className="mb-5 text-sm text-[#475569] dark:text-[#A1A1AA]">
              Your account remains a learner account until an administrator approves the institute. You can sign in while the application is reviewed.
            </p>
            <Link href="/login">
              <Button variant="primary">Go to Sign in</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[460px] px-4 py-12">
      <Card>
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950/40 px-3 py-1 text-xs font-semibold text-[#2563EB] dark:text-blue-300">
            {registerAsInstitute ? (
              <>
                <Building2 className="h-3.5 w-3.5 text-[#F97316]" />
                <span>Teacher / Institute Registration</span>
              </>
            ) : (
              <>
                <GraduationCap className="h-3.5 w-3.5" />
                <span>Student Registration</span>
              </>
            )}
          </div>
          <CardTitle className="text-2xl">Create your account</CardTitle>
          <CardDescription>
            Join Quiz Mania as a Student or register your Institute.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSignup} className="space-y-4">
            {error && (
              <div className="rounded-[10px] bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 p-3 text-sm text-red-600 dark:text-red-300">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor="signup-name" className="text-sm font-medium text-[#0F2A5C] dark:text-[#FAFAFA]">
                Full name
              </label>
              <Input
                id="signup-name"
                name="name"
                type="text"
                autoComplete="name"
                minLength={2}
                maxLength={100}
                placeholder="Your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="signup-email" className="text-sm font-medium text-[#0F2A5C] dark:text-[#FAFAFA]">
                Email
              </label>
              <Input
                id="signup-email"
                name="email"
                type="email"
                autoComplete="email"
                maxLength={254}
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="signup-password" className="text-sm font-medium text-[#0F2A5C] dark:text-[#FAFAFA]">
                Password
              </label>
              <Input
                id="signup-password"
                name="password"
                type="password"
                autoComplete="new-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                maxLength={128}
              />
            </div>

            {/* Optional Institute / Teacher Registration Checkbox */}
            <label htmlFor="signup-register-institute" className="flex items-start gap-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#27272A] bg-[#F8FAFC] dark:bg-[#18181B] p-3 cursor-pointer hover:border-[#F97316]/60 transition-colors">
              <input
                id="signup-register-institute"
                name="registerAsInstitute"
                type="checkbox"
                checked={registerAsInstitute}
                onChange={(e) => setRegisterAsInstitute(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#CBD5E1] text-[#F97316] focus:ring-[#F97316]"
              />
              <div className="text-xs">
                <span className="font-semibold text-[#0F2A5C] dark:text-[#FAFAFA] block">
                  Register as an Organization / Institute
                </span>
                <span className="text-[#64748B] dark:text-[#A1A1AA]">
                  Grants Teacher access to create quizzes, track cohorts, and represent your institute.
                </span>
              </div>
            </label>

            {registerAsInstitute && (
              <div className="space-y-3 rounded-xl border border-[#FED7AA] dark:border-orange-900/50 bg-[#FFF7ED]/50 dark:bg-orange-950/20 p-3.5 animate-in fade-in">
                <div className="space-y-1.5">
                  <label htmlFor="signup-org-name" className="text-xs font-semibold text-[#0F2A5C] dark:text-[#FAFAFA]">
                    Organization / Institute Name *
                  </label>
                  <Input
                    id="signup-org-name"
                    name="organizationName"
                    type="text"
                    minLength={2}
                    maxLength={120}
                    placeholder="e.g., Kathmandu Loksewa Academy"
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    required={registerAsInstitute}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="signup-org-purpose" className="text-xs font-semibold text-[#0F2A5C] dark:text-[#FAFAFA]">
                    Purpose (Optional)
                  </label>
                  <Input
                    id="signup-org-purpose"
                    name="organizationPurpose"
                    type="text"
                    maxLength={240}
                    placeholder="e.g., Loksewa & Technical Exam Coaching"
                    value={organizationPurpose}
                    onChange={(e) => setOrganizationPurpose(e.target.value)}
                  />
                </div>
              </div>
            )}

            <Button id="signup-submit-btn" name="signupSubmit" type="submit" className="w-full" disabled={loading}>
              {loading
                ? "Creating account..."
                : registerAsInstitute
                ? "Register Teacher & Institute"
                : "Create Student Account"}
            </Button>
          </form>

          {!registerAsInstitute && (
            <>
              <div className="relative my-5">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-[#E2E8F0] dark:border-[#27272A]" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white dark:bg-[#121214] px-2 text-[#475569] dark:text-[#A1A1AA]">or</span>
                </div>
              </div>

              <Button
                variant="outline"
                className="w-full"
                onClick={handleGoogleSignup}
                type="button"
              >
                Continue with Google
              </Button>
            </>
          )}

          <p className="mt-6 text-center text-sm text-[#475569] dark:text-[#A1A1AA]">
            Already have an account?{" "}
            <Link
              href="/login"
              className="text-[#2563EB] dark:text-blue-400 hover:underline font-medium"
            >
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
