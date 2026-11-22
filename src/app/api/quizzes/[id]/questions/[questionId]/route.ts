import { NextRequest, NextResponse } from "next/server";
import { deleteQuestion } from "@/lib/data/db";

export const dynamic = "force-dynamic";

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string; questionId: string } }
) {
  try {
    const updatedQuiz = await deleteQuestion(params.id, params.questionId);

    if (!updatedQuiz) {
      return NextResponse.json(
        { error: "Quiz or question not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      quiz: updatedQuiz,
      remainingQuestionsCount: updatedQuiz.questions.length,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete question" },
      { status: 500 }
    );
  }
}
