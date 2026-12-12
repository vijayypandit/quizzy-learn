import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/server-user";
import { prisma, isDbAvailable } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import {
  MAX_SPREADSHEET_BYTES,
  parseQuestionsSpreadsheet,
} from "@/lib/import/question-spreadsheet";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    if (user.role !== "CREATOR" && user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Only teachers (approved organizations) and admins can upload question sheets." },
        { status: 403 }
      );
    }

    if (user.role === "CREATOR" && user.orgId) {
      if (!isDbAvailable()) {
        return NextResponse.json(
          { error: "Organization status is unavailable." },
          { status: 503 }
        );
      }
      const org = await prisma.organization.findUnique({
        where: { id: user.orgId },
        select: { status: true },
      });
      if (org?.status !== "APPROVED") {
        return NextResponse.json(
          { error: "Organization approval is required before importing quiz questions." },
          { status: 403 }
        );
      }
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please attach an .xlsx or .csv file in the 'file' field." },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json({ error: "The uploaded file is empty." }, { status: 400 });
    }
    if (file.size > MAX_SPREADSHEET_BYTES) {
      return NextResponse.json(
        { error: "File exceeds the 2 MB limit." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await parseQuestionsSpreadsheet(buffer, file.name);

    if (result.questions.length === 0) {
      return NextResponse.json(
        {
          error: result.errors[0] || "No valid questions found in the uploaded file.",
          errors: result.errors,
        },
        { status: 400 }
      );
    }

    logger.info("API:Quizzes:ImportQuestions", "Imported questions from spreadsheet", {
      userId: user.id,
      role: user.role,
      filename: file.name,
      importedCount: result.questions.length,
      errorCount: result.errors.length,
    });

    return NextResponse.json({
      questions: result.questions,
      importedCount: result.questions.length,
      errors: result.errors,
    });
  } catch (error) {
    const traceId = logger.traceError(
      "API:Quizzes:ImportQuestions",
      "Failed to parse uploaded question spreadsheet",
      error,
      { path: "/api/quizzes/import-questions", method: "POST" }
    );
    return NextResponse.json(
      { error: "Failed to process the uploaded spreadsheet.", traceId },
      { status: 500 }
    );
  }
}
