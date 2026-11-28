import { NextRequest, NextResponse } from "next/server";
import { verifyCertificate } from "@/lib/data/db";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { code: string } }
) {
  try {
    const ip = getClientIp(request);
    const rl = await checkRateLimit(`verify:${ip}`, 30, 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { valid: false, message: "Too many verification requests. Please try again shortly." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    logger.info("API:Verify", `Verification requested for certificate code: ${params.code}`);
    const result = await verifyCertificate(params.code);
    logger.info("API:Verify", `Verification completed for code: ${params.code}`, { valid: result.valid });
    return NextResponse.json(result);
  } catch (error) {
    logger.error("API:Verify", `Error during verification for code: ${params.code}`, error);
    return NextResponse.json(
      { valid: false, message: "Verification check failed" },
      { status: 500 }
    );
  }
}
