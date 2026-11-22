import { NextRequest, NextResponse } from "next/server";
import { createAttempt } from "@/lib/data/db";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { userAnswers, timeSpentSeconds, startedAt, userId } = body;

    logger.info("API:Attempt", `Submission received for quiz ${params.id}`, {
      userId,
      answersCount: Array.isArray(userAnswers) ? userAnswers.length : 0,
      timeSpentSeconds,
    });

    if (!Array.isArray(userAnswers)) {
      logger.warn("API:Attempt", "Invalid payload: userAnswers is not an array");
      return NextResponse.json(
        { error: "userAnswers must be an array" },
        { status: 400 }
      );
    }

    const attempt = await createAttempt({
      quizId: params.id,
      userId,
      userAnswers,
      timeSpentSeconds: Number(timeSpentSeconds) || 0,
      startedAt,
    });

    logger.info("API:Attempt", `Attempt graded successfully`, {
      attemptId: attempt.id,
      score: attempt.score,
      percentage: attempt.percentage,
      passed: attempt.passed,
    });

    return NextResponse.json({ attemptId: attempt.id, attempt }, { status: 201 });
  } catch (error) {
    logger.error("API:Attempt", `Error creating attempt for quiz ${params.id}`, error);
    return NextResponse.json(
      { error: "Failed to submit attempt" },
      { status: 500 }
    );
  }
}
