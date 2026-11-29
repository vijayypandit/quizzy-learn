import { NextRequest, NextResponse } from "next/server";
import { getQuizzes, createQuiz } from "@/lib/data/db";
import { QuizCreateSchema } from "@/lib/validations/quiz";
import { getAuthenticatedUser } from "@/lib/auth/server-user";
import { logger } from "@/lib/logger";
import { prisma, isDbAvailable } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || undefined;
    const subject = searchParams.get("subject") || undefined;
    const language = searchParams.get("language") || undefined;
    const sort = (searchParams.get("sort") as "newest" | "oldest") || "newest";
    const partnerOnly = searchParams.get("partner") === "true";
    const requestedCreatorId = searchParams.get("creatorId") || undefined;
    const requestsPrivateQuizzes =
      searchParams.get("includeDrafts") === "true" ||
      searchParams.get("includeAllApprovals") === "true";
    const user = await getAuthenticatedUser(request);

    if (requestsPrivateQuizzes && !user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (
      requestsPrivateQuizzes &&
      user?.role !== "CREATOR" &&
      user?.role !== "SUPER_ADMIN"
    ) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const isAdmin = user?.role === "SUPER_ADMIN";
    const includeDrafts = requestsPrivateQuizzes && Boolean(user);
    const includeAllApprovals = requestsPrivateQuizzes && Boolean(user);
    const creatorId = isAdmin
      ? requestedCreatorId
      : requestsPrivateQuizzes
      ? user?.id
      : requestedCreatorId;

    const quizzes = await getQuizzes({
      search,
      subject,
      language,
      sort,
      partnerOnly,
      creatorId,
      includeDrafts,
      includeAllApprovals,
      approvalStatus: requestsPrivateQuizzes ? undefined : "APPROVED",
      summaryOnly: true,
    });

    logger.info("API:Quizzes", `Retrieved ${quizzes.length} quizzes successfully`);
    const responseQuizzes = quizzes.map((quiz) => ({
      ...quiz,
      approvalStatus: quiz.approvalStatus || "APPROVED",
    }));
    return NextResponse.json({ quizzes: responseQuizzes, count: responseQuizzes.length });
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
    if (
      validationResult.data.startAt &&
      validationResult.data.endAt &&
      new Date(validationResult.data.endAt) <= new Date(validationResult.data.startAt)
    ) {
      return NextResponse.json(
        { error: "Quiz end time must be after its start time." },
        { status: 400 }
      );
    }

    const orgId =
      user.role === "CREATOR"
        ? user.orgId ?? null
        : validationResult.data.orgId ?? null;
    if (validationResult.data.isPartner && !orgId) {
      return NextResponse.json(
        { error: "Partner quizzes must belong to an approved organization." },
        { status: 400 }
      );
    }

    if (orgId) {
      if (!isDbAvailable()) {
        return NextResponse.json(
          { error: "Organization status is unavailable." },
          { status: 503 }
        );
      }
      const organization = await prisma.organization.findUnique({
        where: { id: orgId },
        select: { status: true },
      });
      if (!organization) {
        return NextResponse.json({ error: "Organization not found." }, { status: 400 });
      }
      if (
        organization.status !== "APPROVED" &&
        (user.role === "CREATOR" || validationResult.data.isPartner)
      ) {
        return NextResponse.json(
          { error: "Organization approval is required before creating or publishing partner quizzes." },
          { status: 403 }
        );
      }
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
        orgId,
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
