import { NextRequest, NextResponse } from "next/server";
import { findUserByEmail } from "@/lib/auth/users";
import { isSupabaseConfigured } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getPendingOtpStore } from "@/lib/auth/otp-store";
import { logger } from "@/lib/logger";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      name,
      email,
      password,
      registerAsInstitute = false,
      instituteName = "",
      registrationReason = "",
    } = body;

    if (!name || !String(name).trim()) {
      return NextResponse.json(
        { error: "Full name is required." },
        { status: 400 }
      );
    }

    const normalizedEmail = String(email || "").trim().toLowerCase();
    if (!normalizedEmail || !normalizedEmail.includes("@")) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (!password || String(password).length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters." },
        { status: 400 }
      );
    }

    if (registerAsInstitute && !String(instituteName || "").trim()) {
      return NextResponse.json(
        { error: "Institute name is required when registering as an institute." },
        { status: 400 }
      );
    }

    if (findUserByEmail(normalizedEmail)) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in." },
        { status: 409 }
      );
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    let supabaseUserId: string | undefined;

    // If Supabase Auth is configured, also register user metadata in Supabase Auth
    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        const role = registerAsInstitute ? "CREATOR" : "LEARNER";
        const { data } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: {
              name: String(name).trim(),
              role,
              instituteName: registerAsInstitute ? String(instituteName).trim() : undefined,
              registrationReason: registerAsInstitute ? String(registrationReason).trim() : undefined,
            },
          },
        });
        if (data?.user?.id) {
          supabaseUserId = data.user.id;
        }
      } catch (err) {
        logger.warn("API:Auth:SendOTP", "Supabase signUp notice during OTP step", err);
      }
    }

    getPendingOtpStore().set(normalizedEmail, {
      name: String(name).trim(),
      email: normalizedEmail,
      password: String(password),
      registerAsInstitute: Boolean(registerAsInstitute),
      instituteName: registerAsInstitute ? String(instituteName).trim() : undefined,
      registrationReason: registerAsInstitute ? String(registrationReason).trim() : undefined,
      otp,
      expiresAt: Date.now() + 10 * 60 * 1000, // 10 minutes
      supabaseUserId,
    });

    logger.info("API:Auth:SendOTP", "Verification code generated", {
      email: normalizedEmail,
      registerAsInstitute: Boolean(registerAsInstitute),
    });

    return NextResponse.json({
      ok: true,
      email: normalizedEmail,
      // Returned in non-production / dev mode so verification works even without custom SMTP
      devOtp: process.env.NODE_ENV !== "production" ? otp : undefined,
    });
  } catch (err) {
    logger.error("API:Auth:SendOTP", "Failed to send verification code", err);
    return NextResponse.json(
      { error: "Failed to send verification code." },
      { status: 500 }
    );
  }
}
