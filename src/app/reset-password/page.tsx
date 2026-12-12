"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [mode, setMode] = useState<"checking" | "request" | "update">("checking");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const hash = window.location.hash;
    const search = window.location.search;
    if (hash.includes("error_code=otp_expired")) {
      setError(
        "This password recovery link has expired or was already used (email scanners sometimes pre-click links). Request a fresh link below."
      );
      setMode("request");
      return;
    }

    const hasRecoveryParams =
      hash.includes("type=recovery") ||
      hash.includes("access_token=") ||
      search.includes("code=");

    const supabase = createClient();
    let settled = false;

    const settleMode = (nextMode: "request" | "update") => {
      if (settled) return;
      settled = true;
      setMode(nextMode);
    };

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (hasRecoveryParams && session)) {
        settleMode("update");
      }
    });

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (data.session) {
          settleMode("update");
        } else if (!hasRecoveryParams) {
          settleMode("request");
        }
      })
      .catch(() => {
        settleMode("request");
      });

    const fallbackTimer = hasRecoveryParams
      ? window.setTimeout(() => {
          settleMode("request");
        }, 2500)
      : undefined;

    return () => {
      if (fallbackTimer) window.clearTimeout(fallbackTimer);
      sub.subscription.unsubscribe();
    };
  }, []);

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const supabase = createClient();
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (resetErr) {
        setError(resetErr.message);
      } else {
        setMessage(
          `A fresh password reset link has been sent to ${email}. Open it promptly in the same browser.`
        );
      }
    } catch {
      setError("Failed to send reset link. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updateErr } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (updateErr) {
        setError(updateErr.message);
      } else {
        setMessage("Password updated successfully! Redirecting to sign in...");
        setTimeout(() => {
          router.push("/login");
        }, 1500);
      }
    } catch {
      setError("Failed to update password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-[420px] px-4 py-14">
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">
            {mode === "update"
              ? "Set New Password"
              : mode === "checking"
              ? "Verifying Reset Link"
              : "Reset Password"}
          </CardTitle>
          <CardDescription>
            {mode === "update"
              ? "Enter your new password below."
              : mode === "checking"
              ? "Checking your recovery session..."
              : "Enter your account email to receive a fresh password recovery link."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="mb-4 rounded-[10px] bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 p-3 text-sm text-red-600 dark:text-red-300">
              {error}
            </div>
          )}
          {message && (
            <div className="mb-4 rounded-[10px] bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 p-3 text-sm text-emerald-700 dark:text-emerald-300">
              {message}
            </div>
          )}

          {mode === "checking" ? (
            <div className="space-y-3 py-4">
              <div className="h-10 w-full animate-pulse rounded-[10px] bg-slate-200 dark:bg-zinc-800" />
              <div className="h-10 w-full animate-pulse rounded-[10px] bg-slate-200 dark:bg-zinc-800" />
            </div>
          ) : mode === "update" ? (
            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="reset-new-password" className="text-sm font-medium text-[#0F2A5C] dark:text-[#FAFAFA]">
                  New Password
                </label>
                <Input
                  id="reset-new-password"
                  name="newPassword"
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  maxLength={128}
                  placeholder="Minimum 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="reset-confirm-password" className="text-sm font-medium text-[#0F2A5C] dark:text-[#FAFAFA]">
                  Confirm Password
                </label>
                <Input
                  id="reset-confirm-password"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  maxLength={128}
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
              <Button id="reset-update-btn" name="updatePassword" type="submit" className="w-full" disabled={loading}>
                {loading ? "Updating..." : "Update Password"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleRequestReset} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="reset-email" className="text-sm font-medium text-[#0F2A5C] dark:text-[#FAFAFA]">
                  Email
                </label>
                <Input
                  id="reset-email"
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
              <Button id="reset-send-btn" name="sendResetLink" type="submit" className="w-full" disabled={loading}>
                {loading ? "Sending..." : "Send Reset Link"}
              </Button>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-[#475569] dark:text-[#A1A1AA]">
            Back to{" "}
            <Link href="/login" className="font-semibold text-[#2563EB] hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
