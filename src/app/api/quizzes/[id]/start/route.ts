import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth/server-user";
import { getQuizById } from "@/lib/data/db";
import {
  createQuizAttemptSession,
  InvalidAttemptSessionError,
  verifyQuizAttemptSession,
} from "@/lib/security/quiz-attempt-session";

const StartAttemptSchema = z.object({
  resumeToken: z.string().min(1).optional(),
});

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const quiz = await getQuizById(params.id);
  if (
    !quiz ||
    quiz.status !== "PUBLISHED" ||
    quiz.approvalStatus !== "APPROVED"
  ) {
    return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const parsed = StartAttemptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid attempt session request." }, { status: 400 });
  }

  if (parsed.data.resumeToken) {
    try {
      const session = verifyQuizAttemptSession(
        parsed.data.resumeToken,
        user.id,
        quiz.id
      );
      if (session.expired) {
        return NextResponse.json({ error: "This attempt session has expired." }, { status: 410 });
      }
      return NextResponse.json({
        startedAt: session.startedAt,
        sessionToken: parsed.data.resumeToken,
      });
    } catch (error) {
      if (!(error instanceof InvalidAttemptSessionError)) throw error;
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
  }

  const now = Date.now();
  if (quiz.startAt && now < new Date(quiz.startAt).getTime()) {
    return NextResponse.json({ error: "This quiz is not open yet." }, { status: 409 });
  }
  if (quiz.endAt && now > new Date(quiz.endAt).getTime()) {
    return NextResponse.json({ error: "This quiz is no longer available." }, { status: 409 });
  }

  const sessionToken = createQuizAttemptSession(
    user.id,
    quiz.id,
    quiz.durationMinutes,
    now
  );
  const session = verifyQuizAttemptSession(sessionToken, user.id, quiz.id, now);
  return NextResponse.json({ startedAt: session.startedAt, sessionToken });
}
