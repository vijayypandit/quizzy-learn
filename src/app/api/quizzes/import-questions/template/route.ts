import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/server-user";
import { logger } from "@/lib/logger";
import { buildQuestionsTemplateWorkbook } from "@/lib/import/question-spreadsheet";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    if (user.role !== "CREATOR" && user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Only teachers and admins can download the question template." },
        { status: 403 }
      );
    }

    const buffer = await buildQuestionsTemplateWorkbook();
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="quiz-questions-template.xlsx"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const traceId = logger.traceError(
      "API:Quizzes:ImportTemplate",
      "Failed to generate Excel question template",
      error,
      { path: "/api/quizzes/import-questions/template", method: "GET" }
    );
    return NextResponse.json(
      { error: "Failed to generate Excel template.", traceId },
      { status: 500 }
    );
  }
}
