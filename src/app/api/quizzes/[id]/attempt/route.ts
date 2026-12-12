import { NextRequest, NextResponse } from "next/server";
import {
  AttemptLimitReachedError,
  createAttempt,
  getQuizById,
} from "@/lib/data/db";
import { getAuthenticatedUser } from "@/lib/auth/server-user";
import { signAttemptReportPath } from "@/lib/security/report-url";
import { logger } from "@/lib/logger";
import { z } from "zod";
import {
  getSubmissionKey,
  InvalidAttemptSessionError,
  verifyQuizAttemptSession,
} from "@/lib/security/quiz-attempt-session";

const AttemptSubmissionSchema = z.object({
  attemptSessionToken: z.string().min(1),
  userAnswers: z.array(
    z.object({
      questionId: z.string().min(1),
      selectedIndex: z.number().int().min(0).max(3).nullable(),
    })
  ).max(100),
});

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

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }
    const validation = AttemptSubmissionSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid attempt submission.", details: validation.error.format() },
        { status: 400 }
      );
    }

    const { userAnswers, attemptSessionToken } = validation.data;
    const questionIds = new Set(quiz.questions.map((question) => question.id));
    const submittedIds = new Set(userAnswers.map((answer) => answer.questionId));
    if (
      userAnswers.length !== quiz.questions.length ||
      submittedIds.size !== userAnswers.length ||
      userAnswers.some((answer) => !questionIds.has(answer.questionId))
    ) {
      return NextResponse.json(
        { error: "Submit exactly one answer for every quiz question." },
        { status: 400 }
      );
    }

    const session = verifyQuizAttemptSession(
      attemptSessionToken,
      sessionUser.id,
      quiz.id
    );
    if (session.expired) {
      return NextResponse.json({ error: "This attempt session has expired." }, { status: 410 });
    }
    const startedAtMs = new Date(session.startedAt).getTime();
    if (
      (quiz.startAt && startedAtMs < new Date(quiz.startAt).getTime()) ||
      (quiz.endAt && startedAtMs > new Date(quiz.endAt).getTime())
    ) {
      return NextResponse.json({ error: "Attempt session is outside the quiz schedule." }, { status: 403 });
    }

    const attempt = await createAttempt({
      quizId: params.id,
      userId: sessionUser.id,
      userAnswers,
      startedAt: session.startedAt,
      submissionKey: getSubmissionKey(attemptSessionToken),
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
    if (error instanceof AttemptLimitReachedError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof InvalidAttemptSessionError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    logger.error("API:Attempt", `Error creating attempt for quiz ${params.id}`, error);
    return NextResponse.json(
      { error: "Failed to submit attempt" },
      { status: 500 }
    );
  }
}
