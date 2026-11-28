import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { updateQuiz } from "@/lib/data/db";
import { getAuthenticatedUser } from "@/lib/auth/server-user";
import { logger } from "@/lib/logger";

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user || user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Only admins can approve or reject quizzes." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { approvalStatus, rejectionReason } = body;

    if (approvalStatus !== "APPROVED" && approvalStatus !== "REJECTED") {
      return NextResponse.json(
        { error: "Invalid approvalStatus. Must be APPROVED or REJECTED." },
        { status: 400 }
      );
    }

    if (approvalStatus === "REJECTED" && !String(rejectionReason || "").trim()) {
      return NextResponse.json(
        { error: "A rejection reason is required when rejecting a quiz." },
        { status: 400 }
      );
    }

    const updated = await updateQuiz(params.id, {
      approvalStatus,
      rejectionReason: approvalStatus === "REJECTED" ? String(rejectionReason).trim() : null,
      ...(approvalStatus === "APPROVED" ? { status: "PUBLISHED" } : {}),
    });

    if (!updated) {
      return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
    }

    revalidatePath("/");
    revalidatePath("/marketplace");
    revalidatePath("/dashboard");
    revalidatePath("/admin");

    return NextResponse.json(
      { quiz: updated },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error) {
    const traceId = logger.traceError("API:Admin:QuizApproval", "Failed to update quiz approval status", error, {
      path: `/api/admin/quizzes/${params.id}/approval`,
      method: "PUT",
    });
    return NextResponse.json(
      { error: "Failed to update quiz approval status", traceId },
      { status: 500 }
    );
  }
}
