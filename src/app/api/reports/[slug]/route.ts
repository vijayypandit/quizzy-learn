import { NextRequest, NextResponse } from "next/server";
import { getAttemptById, getQuizById } from "@/lib/data/db";
import { getAuthenticatedUser } from "@/lib/auth/server-user";
import {
  canAccessAttemptReport,
  verifyAttemptReportSlug,
} from "@/lib/security/report-url";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const attemptId = verifyAttemptReportSlug(params.slug);
    if (!attemptId) {
      logger.warn("API:Reports:Get", "Invalid or tampered report token", {
        slug: params.slug,
      });
      return NextResponse.json(
        { error: "Invalid or tampered report link." },
        { status: 403 }
      );
    }

    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required to view this report." },
        { status: 401 }
      );
    }

    const attempt = await getAttemptById(attemptId);
    if (!attempt) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    const quiz = await getQuizById(attempt.quizId);
    if (!canAccessAttemptReport(user, attempt, quiz)) {
      logger.warn("API:Reports:Get", "Forbidden report access attempt (IDOR blocked)", {
        userId: user.id,
        role: user.role,
        attemptId,
      });
      return NextResponse.json(
        { error: "Forbidden: You do not have permission to view this report." },
        { status: 403 }
      );
    }

    return NextResponse.json({ attempt });
  } catch (error) {
    const traceId = logger.traceError("API:Reports:Get", "Failed to load report", error, {
      path: `/api/reports/${params.slug}`,
      method: "GET",
    });
    return NextResponse.json(
      { error: "Internal server error", traceId },
      { status: 500 }
    );
  }
}
