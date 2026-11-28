import { NextRequest, NextResponse } from "next/server";
import { getQuizById, updateQuiz, globalStore } from "@/lib/data/db";
import { getAuthenticatedUser } from "@/lib/auth/server-user";
import { prisma, isDbAvailable } from "@/lib/prisma";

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
      (user?.role === "CREATOR" &&
        (quiz.creatorId === user.id || (user.orgId && quiz.orgId === user.orgId)));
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
  } catch {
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

    if (user.role === "CREATOR") {
      const isOwner =
        existing.creatorId === user.id ||
        (user.orgId && existing.orgId === user.orgId);
      if (!isOwner) {
        return NextResponse.json(
          { error: "Forbidden: You can only modify your own or institute's quizzes." },
          { status: 403 }
        );
      }

      // Teachers cannot self-approve quizzes
      delete body.approvalStatus;
      delete body.rejectionReason;

      // When a teacher publishes an unlisted/draft quiz, route it to Admin approval unless already approved
      if (body.status === "PUBLISHED" && existing.approvalStatus !== "APPROVED") {
        body.approvalStatus = "PENDING_APPROVAL";
      }
    }

    const updatedQuiz = await updateQuiz(params.id, body);
    if (!updatedQuiz) {
      return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
    }

    return NextResponse.json({ quiz: updatedQuiz });
  } catch {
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
      existing.creatorId !== user.id &&
      !(user.orgId && existing.orgId === user.orgId)
    ) {
      return NextResponse.json(
        { error: "Forbidden: You can only delete your own quizzes." },
        { status: 403 }
      );
    }

    if (isDbAvailable()) {
      await prisma.$transaction([
        prisma.certificate.deleteMany({ where: { quizId: params.id } }),
        prisma.attempt.deleteMany({ where: { quizId: params.id } }),
        prisma.question.deleteMany({ where: { quizId: params.id } }),
        prisma.quiz.delete({ where: { id: params.id } }),
      ]);
    }

    if (globalStore.quizzesStore) {
      globalStore.quizzesStore.delete(params.id);
    }

    return NextResponse.json({ deleted: true, id: params.id });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete quiz" },
      { status: 500 }
    );
  }
}
