import { NextRequest, NextResponse } from "next/server";
import { getQuizzes, createQuiz } from "@/lib/data/db";
import { QuizCreateSchema } from "@/lib/validations/quiz";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || undefined;
    const subject = searchParams.get("subject") || undefined;
    const language = searchParams.get("language") || undefined;
    const sort = (searchParams.get("sort") as "newest" | "oldest") || "newest";
    const partnerOnly = searchParams.get("partner") === "true";
    const creatorId = searchParams.get("creatorId") || undefined;
    const includeDrafts = searchParams.get("includeDrafts") === "true";

    logger.info("API:Quizzes", "GET /api/quizzes query received", {
      search,
      subject,
      language,
      sort,
      partnerOnly,
    });

    const quizzes = await getQuizzes({
      search,
      subject,
      language,
      sort,
      partnerOnly,
      creatorId,
      includeDrafts,
    });

    logger.info("API:Quizzes", `Retrieved ${quizzes.length} quizzes successfully`);
    return NextResponse.json({ quizzes, count: quizzes.length });
  } catch (error) {
    logger.error("API:Quizzes", "Error fetching quizzes", error);
    return NextResponse.json(
      { error: "Failed to fetch quizzes" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate with Zod (enforces title required, min 1 question, each question has 1 correct answer)
    const validationResult = QuizCreateSchema.safeParse(body);
    if (!validationResult.success) {
      logger.warn("API:Quizzes", "Validation failed for new quiz", validationResult.error.format());
      return NextResponse.json(
        {
          error: "Validation failed",
          details: validationResult.error.format(),
        },
        { status: 400 }
      );
    }

    const quiz = await createQuiz(validationResult.data);
    logger.info("API:Quizzes", "New quiz created successfully", { quizId: quiz.id, title: quiz.titleEn });
    return NextResponse.json({ quiz }, { status: 201 });
  } catch (error) {
    logger.error("API:Quizzes", "Error creating quiz", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
