import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { getSessionSecret } from "@/lib/auth/session";

export const MAX_QUIZ_ATTEMPTS = 3;

interface QuizAttemptSessionClaims {
  userId: string;
  quizId: string;
  startedAt: number;
  expiresAt: number;
  nonce: string;
}

export class InvalidAttemptSessionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidAttemptSessionError";
  }
}

function sign(payload: string): Buffer {
  return createHmac("sha256", getSessionSecret()).update(payload).digest();
}

export function createQuizAttemptSession(
  userId: string,
  quizId: string,
  durationMinutes: number,
  now = Date.now()
): string {
  const claims: QuizAttemptSessionClaims = {
    userId,
    quizId,
    startedAt: now,
    expiresAt: now + (durationMinutes * 60 + 60) * 1000,
    nonce: randomBytes(16).toString("hex"),
  };
  const payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
  return `${payload}.${sign(payload).toString("base64url")}`;
}

export function verifyQuizAttemptSession(
  token: string,
  userId: string,
  quizId: string,
  now = Date.now()
): { startedAt: string; expired: boolean } {
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) {
    throw new InvalidAttemptSessionError("Invalid quiz attempt session.");
  }

  let actualSignature: Buffer;
  let claims: QuizAttemptSessionClaims;
  try {
    actualSignature = Buffer.from(signature, "base64url");
    const expectedSignature = sign(payload);
    if (
      actualSignature.length !== expectedSignature.length ||
      !timingSafeEqual(actualSignature, expectedSignature)
    ) {
      throw new InvalidAttemptSessionError("Invalid quiz attempt session.");
    }

    claims = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as QuizAttemptSessionClaims;
  } catch (error) {
    if (error instanceof InvalidAttemptSessionError) throw error;
    throw new InvalidAttemptSessionError("Invalid quiz attempt session.");
  }

  if (
    claims.userId !== userId ||
    claims.quizId !== quizId ||
    !Number.isSafeInteger(claims.startedAt) ||
    !Number.isSafeInteger(claims.expiresAt) ||
    claims.startedAt > now ||
    typeof claims.nonce !== "string"
  ) {
    throw new InvalidAttemptSessionError("Invalid quiz attempt session.");
  }

  return {
    startedAt: new Date(claims.startedAt).toISOString(),
    expired: claims.expiresAt < now,
  };
}

export function getSubmissionKey(sessionToken: string): string {
  return createHmac("sha256", getSessionSecret())
    .update(`quiz-submission:${sessionToken}`)
    .digest("hex");
}
