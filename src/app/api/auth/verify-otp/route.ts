import { NextRequest, NextResponse } from "next/server";
import { getPendingOtpStore } from "@/lib/auth/otp-store";
import { createLocalUser } from "@/lib/auth/users";
import { registerOrganization } from "@/lib/data/db";
import { prisma, isDbAvailable, markDbStatus } from "@/lib/prisma";
import {
  AuthRole,
  isSupabaseConfigured,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";

export async function POST(request: NextRequest) {
  try {
    const { email, otp } = await request.json();
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const code = String(otp || "").trim();

    if (!normalizedEmail || !code) {
      return NextResponse.json(
        { error: "Email and verification code are required." },
        { status: 400 }
      );
    }

    const store = getPendingOtpStore();
    const pending = store.get(normalizedEmail);

    if (!pending) {
      return NextResponse.json(
        { error: "No pending verification found for this email. Please request a new code." },
        { status: 400 }
      );
    }

    if (Date.now() > pending.expiresAt) {
      store.delete(normalizedEmail);
      return NextResponse.json(
        { error: "Verification code expired. Please request a new code." },
        { status: 400 }
      );
    }

    if (pending.otp !== code) {
      return NextResponse.json(
        { error: "Invalid verification code. Please check and try again." },
        { status: 400 }
      );
    }

    const assignedRole: AuthRole = pending.registerAsInstitute
      ? "CREATOR"
      : "LEARNER";

    // 1. Create local user record (ensures immediate login works)
    const { user, error } = createLocalUser({
      name: pending.name,
      email: pending.email,
      password: pending.password,
      role: assignedRole,
    });

    if (error || !user) {
      return NextResponse.json(
        { error: error || "Could not create account." },
        { status: 409 }
      );
    }

    const effectiveId = pending.supabaseUserId || user.id;
    const finalUser = { ...user, id: effectiveId };

    // 2. Sync to PostgreSQL users table via Prisma if reachable
    if (isDbAvailable()) {
      try {
        await prisma.user.upsert({
          where: { email: finalUser.email },
          update: { name: finalUser.name, role: assignedRole },
          create: {
            id: finalUser.id,
            name: finalUser.name,
            email: finalUser.email,
            role: assignedRole,
          },
        });
      } catch {
        markDbStatus(false);
      }
    }

    // 3. Also sync via Supabase HTTPS PostgREST if table exists in Supabase
    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        await supabase.from("users").upsert(
          {
            id: finalUser.id,
            name: finalUser.name,
            email: finalUser.email,
            role: assignedRole,
          },
          { onConflict: "email" }
        );
      } catch {}
    }

    // 4. If registering as an institute, create PENDING organization record
    let organization = null;
    if (pending.registerAsInstitute && pending.instituteName) {
      organization = await registerOrganization({
        name: pending.instituteName,
        description:
          pending.registrationReason ||
          `Institute registered by ${pending.name}`,
        email: finalUser.email,
        createdById: finalUser.id,
      });

      if (isSupabaseConfigured()) {
        try {
          const supabase = createClient();
          await supabase.from("organizations").insert({
            id: organization.id,
            name: organization.name,
            slug: organization.slug,
            description: organization.description,
            status: "PENDING",
            createdById: finalUser.id,
          });
        } catch {}
      }
    }

    store.delete(normalizedEmail);

    const token = await signSessionToken(finalUser);
    const response = NextResponse.json(
      { user: finalUser, organization },
      { status: 201 }
    );
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    logger.info("API:Auth:VerifyOTP", "Account verified & created", {
      email: finalUser.email,
      role: finalUser.role,
      institute: organization?.name,
    });

    return response;
  } catch (err) {
    logger.error("API:Auth:VerifyOTP", "OTP verification error", err);
    return NextResponse.json(
      { error: "Failed to verify code." },
      { status: 500 }
    );
  }
}
