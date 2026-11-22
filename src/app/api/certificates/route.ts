import { NextRequest, NextResponse } from "next/server";
import { createCertificate } from "@/lib/data/db";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { attemptId, recipientName } = body;

    logger.info("API:Certificates", "Certificate generation requested", { attemptId, recipientName });

    if (!attemptId) {
      logger.warn("API:Certificates", "Generation rejected: missing attemptId");
      return NextResponse.json(
        { error: "attemptId is required" },
        { status: 400 }
      );
    }

    const origin = request.nextUrl.origin || "https://quizzylearn.com";
    const certificate = await createCertificate(attemptId, recipientName, origin);

    logger.info("API:Certificates", "Certificate created successfully", {
      code: certificate.certificateCode,
      recipient: certificate.recipientName,
    });

    return NextResponse.json({ certificate }, { status: 201 });
  } catch (error: unknown) {
    logger.error("API:Certificates", "Error creating certificate", error);
    const message = error instanceof Error ? error.message : "Failed to generate certificate";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
