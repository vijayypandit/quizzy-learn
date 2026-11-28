import { NextRequest, NextResponse } from "next/server";
import { createAttempt, getQuizById } from "@/lib/data/db";
import { getAuthenticatedUser } from "@/lib/auth/server-user";
import { signAttemptReportPath } from "@/lib/security/report-url";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const sessionUser = await getAuthenticatedUser(request);
    if (!sessionUser) {
      return NextResponse.json(
        { error: "Authentication required to submit an attempt." },
        { status: 401 }
      );
    }

    const quiz = await getQuizById(params.id);
    if (
      !quiz ||
      quiz.status !== "PUBLISHED" ||
      (quiz.approvalStatus !== undefined && quiz.approvalStatus !== "APPROVED")
    ) {
      return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
    }

    const body = await request.json();
    const { userAnswers, timeSpentSeconds, startedAt } = body;

    if (!Array.isArray(userAnswers)) {
      logger.warn("API:Attempt", "Invalid payload: userAnswers is not an array");
      return NextResponse.json(
        { error: "userAnswers must be an array" },
        { status: 400 }
      );
    }

    const attempt = await createAttempt({
      quizId: params.id,
      userId: sessionUser.id,
      userAnswers,
      timeSpentSeconds: Number(timeSpentSeconds) || 0,
      startedAt,
    });

    logger.info("API:Attempt", "Attempt graded successfully", {
      attemptId: attempt.id,
      score: attempt.score,
      percentage: attempt.percentage,
      passed: attempt.passed,
    });

    const reportUrl = signAttemptReportPath(attempt.id, attempt.quizTitleEn);
    return NextResponse.json({ attemptId: attempt.id, reportUrl, attempt }, { status: 201 });
  } catch (error) {
    logger.error("API:Attempt", `Error creating attempt for quiz ${params.id}`, error);
    return NextResponse.json(
      { error: "Failed to submit attempt" },
      { status: 500 }
    );
  }
}
