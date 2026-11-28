import { NextRequest, NextResponse } from "next/server";
import { prisma, isDbAvailable, markDbStatus } from "@/lib/prisma";
import { SEED_FEEDBACKS } from "@/lib/data/seed-data";
import { getAuthenticatedUser } from "@/lib/auth/server-user";
import { logger } from "@/lib/logger";

export async function GET() {
  if (isDbAvailable()) {
    try {
      const feedbacks = await prisma.feedback.findMany({
        include: { user: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      });
      if (feedbacks && feedbacks.length > 0) {
        logger.info("API:Feedbacks", `Fetched ${feedbacks.length} feedbacks from database`);
        return NextResponse.json({
          feedbacks: feedbacks.map((fb) => ({
            ...fb,
            userName: fb.user?.name || "Quiz Mania Student",
          })),
        });
      }
    } catch (err) {
      markDbStatus(false);
      logger.warn("API:Feedbacks", "Database query failed, serving seed feedbacks fallback", err);
    }
  }
  logger.info("API:Feedbacks", `Serving ${SEED_FEEDBACKS.length} seed feedbacks`);
  return NextResponse.json({ feedbacks: SEED_FEEDBACKS });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { comment, rating = 5, category = "suggestion", email = "", name = "" } = body;

    logger.info("API:Feedbacks", "Received new feedback submission", { rating, category });

    if (!comment || typeof comment !== "string") {
      logger.warn("API:Feedbacks", "Validation failed: comment is required");
      return NextResponse.json(
        { error: "Comment is required" },
        { status: 400 }
      );
    }

    const authUser = await getAuthenticatedUser(request);
    if (!authUser) {
      return NextResponse.json(
        { error: "Please sign in to submit feedback." },
        { status: 401 }
      );
    }

    if (isDbAvailable()) {
      try {
        const targetQuiz = await prisma.quiz.findFirst({ select: { id: true } });

        if (targetQuiz) {
          const feedback = await prisma.feedback.create({
            data: {
              userId: authUser.id,
              quizId: targetQuiz.id,
              rating: Math.min(5, Math.max(1, Number(rating) || 5)),
              comment: comment.trim(),
            },
          });
          logger.info("API:Feedbacks", "Feedback recorded to database successfully", { id: feedback.id });
          return NextResponse.json(
            {
              feedback: {
                ...feedback,
                userName: String(name || "").trim() || authUser.name || "Quiz Mania Student",
              },
            },
            { status: 201 }
          );
        }
      } catch (dbErr) {
        markDbStatus(false);
        logger.warn("API:Feedbacks", "Database write fallback activated", dbErr);
      }
    }

    // Return accepted response
    const newFeedback = {
      id: `fb-${Date.now()}`,
      userId: authUser.id,
      quizId: "quiz-general",
      userName: String(name || "").trim() || authUser.name || "Quiz Mania Student",
      category,
      email: email || undefined,
      rating: Math.min(5, Math.max(1, Number(rating) || 5)),
      comment: comment.trim(),
      createdAt: new Date().toISOString(),
    };
    logger.info("API:Feedbacks", "Feedback accepted via memory fallback", { id: newFeedback.id });
    return NextResponse.json({ feedback: newFeedback }, { status: 201 });
  } catch (error) {
    const traceId = logger.traceError("API:Feedbacks", "Failed to submit feedback", error, {
      path: "/api/feedbacks",
      method: "POST",
    });
    return NextResponse.json(
      { error: "Failed to submit feedback", traceId },
      { status: 500 }
    );
  }
}
