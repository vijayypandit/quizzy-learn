import { createHmac, timingSafeEqual } from "crypto";
import type { AuthenticatedUser } from "@/lib/auth/server-user";
import { getSessionSecret } from "@/lib/auth/session";

function getReportSecret(): string {
  return getSessionSecret();
}

export function slugifyQuizTitle(title: string): string {
  const cleaned = (title || "quiz-report")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return cleaned || "quiz-report";
}

function signAttemptId(attemptId: string): string {
  return createHmac("sha256", getReportSecret())
    .update(attemptId)
    .digest("hex")
    .slice(0, 16);
}

/**
 * Generates a meaningful, tamper-proof report URL path:
 * /reports/<quiz-slug>--<base64url(attemptId|hmac16)>
 */
export function signAttemptReportPath(attemptId: string, quizTitle: string): string {
  const slug = slugifyQuizTitle(quizTitle);
  const sig = signAttemptId(attemptId);
  const token = Buffer.from(`${attemptId}|${sig}`, "utf8").toString("base64url");
  return `/reports/${slug}--${token}`;
}

/**
 * Verifies a report slug/token and returns the underlying attemptId, or null if tampered.
 */
export function verifyAttemptReportSlug(reportSlug: string): string | null {
  try {
    const sepIdx = reportSlug.lastIndexOf("--");
    if (sepIdx === -1) return null;
    const token = reportSlug.slice(sepIdx + 2);
    if (!token) return null;

    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const pipeIdx = decoded.lastIndexOf("|");
    if (pipeIdx === -1) return null;

    const attemptId = decoded.slice(0, pipeIdx);
    const providedSig = decoded.slice(pipeIdx + 1);
    if (!attemptId || !providedSig) return null;

    const expectedSig = signAttemptId(attemptId);
    const a = Buffer.from(providedSig, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return null;
    }
    return attemptId;
  } catch {
    return null;
  }
}

/**
 * Enforces strict RBAC / ownership for viewing an attempt report:
 * - SUPER_ADMIN: can view any report
 * - CREATOR (Teacher): can view reports for quizzes they created or belonging to their organization
 * - LEARNER (Student): can ONLY view their own attempt report
 */
export function canAccessAttemptReport(
  user: AuthenticatedUser | null,
  attempt: { userId: string },
  quiz?: { creatorId?: string; orgId?: string | null } | null
): boolean {
  if (!user) return false;
  if (user.role === "SUPER_ADMIN") return true;
  if (attempt.userId === user.id) return true;
  if (user.role === "CREATOR" && quiz) {
    if (quiz.creatorId === user.id) return true;
    if (user.orgId && quiz.orgId === user.orgId) return true;
  }
  return false;
}
