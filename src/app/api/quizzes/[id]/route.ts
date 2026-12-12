import { NextRequest, NextResponse } from "next/server";
import { getQuizById, updateQuiz, globalStore } from "@/lib/data/db";
import { getAuthenticatedUser } from "@/lib/auth/server-user";
import { prisma, isDbAvailable } from "@/lib/prisma";
import { QuizUpdateSchema } from "@/lib/validations/quiz";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const quiz = await getQuizById(params.id);
    if (!quiz) {
      return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
    }
    const user = await getAuthenticatedUser(request);
    const canManageQuiz =
      user?.role === "SUPER_ADMIN" ||
      (user?.role === "CREATOR" && quiz.creatorId === user.id);
    if (
      (quiz.status !== "PUBLISHED" ||
        (quiz.approvalStatus !== undefined && quiz.approvalStatus !== "APPROVED")) &&
      !canManageQuiz
    ) {
      return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
    }

    if (canManageQuiz) {
      return NextResponse.json({ quiz });
    }
    const publicQuiz = {
      ...quiz,
      questions: quiz.questions.map(({ id, textEn, textHi, options, marks }) => ({
        id,
        textEn,
        textHi,
        options,
        marks,
      })),
    };
    return NextResponse.json({ quiz: publicQuiz });
  } catch (error) {
    logger.error("API:Quiz:Get", "Failed to fetch quiz", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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
        { error: "Forbidden: Students cannot modify quizzes." },
        { status: 403 }
      );
    }

    const existing = await getQuizById(params.id);
    if (!existing) {
      return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
    }

    const body = await request.json();
    const validation = QuizUpdateSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation failed", details: validation.error.format() },
        { status: 400 }
      );
    }
    const updateData = validation.data;
    const updatedStartAt = updateData.startAt !== undefined ? updateData.startAt : existing.startAt;
    const updatedEndAt = updateData.endAt !== undefined ? updateData.endAt : existing.endAt;
    if (updatedStartAt && updatedEndAt && new Date(updatedEndAt) <= new Date(updatedStartAt)) {
      return NextResponse.json(
        { error: "Quiz end time must be after its start time." },
        { status: 400 }
      );
    }

    if (user.role === "CREATOR") {
      if (existing.creatorId !== user.id) {
        return NextResponse.json(
          { error: "Forbidden: You can only modify quizzes you created." },
          { status: 403 }
        );
      }

      // Teachers cannot self-approve quizzes
      delete updateData.approvalStatus;
      updateData.orgId = updateData.isPartner
        ? existing.orgId || user.orgId || null
        : existing.orgId;
      if (updateData.isPartner && !updateData.orgId) {
        return NextResponse.json(
          { error: "Partner quizzes must belong to an organization." },
          { status: 400 }
        );
      }

      if (user.orgId) {
        if (!isDbAvailable()) {
          return NextResponse.json(
            { error: "Organization approval status is unavailable." },
            { status: 503 }
          );
        }
        const organization = await prisma.organization.findUnique({
          where: { id: user.orgId },
          select: { status: true },
        });
        if (organization?.status !== "APPROVED") {
          return NextResponse.json(
            { error: "Your organization must be approved before managing quizzes." },
            { status: 403 }
          );
        }
      }

      // When a teacher publishes an unlisted/draft quiz, route it to Admin approval unless already approved
      if (updateData.status === "PUBLISHED" && existing.approvalStatus !== "APPROVED") {
        updateData.approvalStatus = "PENDING_APPROVAL";
      }
    } else if (updateData.orgId || updateData.isPartner) {
      if (updateData.isPartner && !(updateData.orgId || existing.orgId)) {
        return NextResponse.json(
          { error: "Partner quizzes must belong to an organization." },
          { status: 400 }
        );
      }
      if (!isDbAvailable()) {
        return NextResponse.json(
          { error: "Organization data is unavailable." },
          { status: 503 }
        );
      }
      const organization = await prisma.organization.findUnique({
        where: { id: updateData.orgId || existing.orgId || "" },
        select: { id: true, status: true },
      });
      if (!organization || (updateData.isPartner && organization.status !== "APPROVED")) {
        return NextResponse.json(
          {
            error: organization
              ? "Partner organization must be approved."
              : "Organization not found.",
          },
          { status: 400 }
        );
      }
    }

    const updatedQuiz = await updateQuiz(params.id, updateData);
    if (!updatedQuiz) {
      return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
    }

    return NextResponse.json({ quiz: updatedQuiz });
  } catch (error) {
    logger.error("API:Quiz:Update", "Failed to update quiz", error);
    return NextResponse.json(
      { error: "Failed to update quiz" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user || user.role === "LEARNER") {
      return NextResponse.json(
        { error: "Forbidden: Only admins or quiz owners can delete quizzes." },
        { status: 403 }
      );
    }

    const existing = await getQuizById(params.id);
    if (!existing) {
      return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
    }

    if (
      user.role !== "SUPER_ADMIN" &&
      existing.creatorId !== user.id
    ) {
      return NextResponse.json(
        { error: "Forbidden: You can only delete your own quizzes." },
        { status: 403 }
      );
    }

    if (process.env.NODE_ENV === "production" && !isDbAvailable()) {
      return NextResponse.json({ error: "Quiz storage is unavailable." }, { status: 503 });
    }

    if (isDbAvailable()) {
      await prisma.$transaction([
        prisma.feedback.deleteMany({ where: { quizId: params.id } }),
        prisma.certificate.deleteMany({ where: { quizId: params.id } }),
        prisma.attempt.deleteMany({ where: { quizId: params.id } }),
        prisma.question.deleteMany({ where: { quizId: params.id } }),
        prisma.quiz.deleteMany({ where: { id: params.id } }),
      ]);
    }

    if (globalStore.quizzesStore) {
      globalStore.quizzesStore.delete(params.id);
    }

    return NextResponse.json({ deleted: true, id: params.id });
  } catch (error) {
    const traceId = logger.traceError("API:Quiz:Delete", "Failed to delete quiz", error, {
      path: `/api/quizzes/${params.id}`,
      method: "DELETE",
    });
    return NextResponse.json(
      { error: "Failed to delete quiz", traceId },
      { status: 500 }
    );
  }
}
