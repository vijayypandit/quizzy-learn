import { NextRequest, NextResponse } from "next/server";
import { createCertificate, getAttemptById } from "@/lib/data/db";
import { getAuthenticatedUser } from "@/lib/auth/server-user";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required to issue a certificate." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { attemptId } = body;

    logger.info("API:Certificates", "Certificate generation requested", { attemptId, userId: user.id });

    if (!attemptId) {
      logger.warn("API:Certificates", "Generation rejected: missing attemptId");
      return NextResponse.json(
        { error: "attemptId is required" },
        { status: 400 }
      );
    }

    const attempt = await getAttemptById(String(attemptId));
    if (!attempt) {
      return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
    }
    if (attempt.userId !== user.id) {
      return NextResponse.json(
        { error: "You can only issue a certificate for your own attempt." },
        { status: 403 }
      );
    }

    const origin = request.nextUrl.origin || "https://quizzylearn.com";
    const certificate = await createCertificate(String(attemptId), user.name, origin);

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
