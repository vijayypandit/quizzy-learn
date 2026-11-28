import { NextRequest, NextResponse } from "next/server";
import { getQuizzes, createQuiz } from "@/lib/data/db";
import { QuizCreateSchema } from "@/lib/validations/quiz";
import { getAuthenticatedUser } from "@/lib/auth/server-user";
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
    const includeAllApprovals = searchParams.get("includeAllApprovals") === "true";

    const quizzes = await getQuizzes({
      search,
      subject,
      language,
      sort,
      partnerOnly,
      creatorId,
      includeDrafts,
      includeAllApprovals,
      summaryOnly: true,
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
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }
    if (user.role === "LEARNER") {
      return NextResponse.json(
        { error: "Forbidden: Students cannot create quizzes." },
        { status: 403 }
      );
    }

    const body = await request.json();

    // Validate with Zod (enforces title required, min 1 / max 30 questions, each question has 1 correct answer)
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

    // Teachers cannot self-approve quizzes; Admins can publish directly as APPROVED
    const isTeacher = user.role === "CREATOR";
    const approvalStatus = isTeacher
      ? "PENDING_APPROVAL"
      : validationResult.data.approvalStatus || "APPROVED";

    const quiz = await createQuiz(
      {
        ...validationResult.data,
        approvalStatus,
        orgId: user.orgId ?? (validationResult.data.isPartner ? "org-vijay-classes-001" : null),
      },
      user.id
    );

    logger.info("API:Quizzes", "New quiz created successfully", {
      quizId: quiz.id,
      title: quiz.titleEn,
      approvalStatus: quiz.approvalStatus,
    });
    return NextResponse.json({ quiz }, { status: 201 });
  } catch (error) {
    logger.error("API:Quizzes", "Error creating quiz", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
