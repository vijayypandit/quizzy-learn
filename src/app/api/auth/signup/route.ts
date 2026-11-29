import { NextRequest, NextResponse } from "next/server";
import { createLocalUser } from "@/lib/auth/users";
import {
  isSupabaseConfigured,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { prisma, isDbAvailable } from "@/lib/prisma";
import { registerOrganization, globalStore } from "@/lib/data/db";
import { logger } from "@/lib/logger";

export async function POST(request: NextRequest) {
  try {
    const {
      name,
      email,
      password,
      registerAsInstitute = false,
      organizationName = "",
      organizationPurpose = "",
    } = await request.json();

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "Name, email, and password are required." },
        { status: 400 }
      );
    }

    if (String(password).length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    if (registerAsInstitute && !String(organizationName).trim()) {
      return NextResponse.json(
        { error: "Organization / Institute Name is required when registering as an institute." },
        { status: 400 }
      );
    }

    // Institute applicants remain learners until an administrator approves their organization.
    const assignedRole = "LEARNER" as const;

    if (isSupabaseConfigured()) {
      if (!isDbAvailable()) {
        return NextResponse.json(
          { error: "Account registration is temporarily unavailable." },
          { status: 503 }
        );
      }

      const supabase = createClient();
      const origin = request.nextUrl.origin;
      const redirectAfterVerify = registerAsInstitute ? "/dashboard" : "/";
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${origin}/auth/callback?redirectTo=${encodeURIComponent(redirectAfterVerify)}`,
          data: {
            name: String(name).trim(),
            role: assignedRole,
            organizationName: registerAsInstitute ? String(organizationName).trim() : undefined,
          },
        },
      });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      // Supabase returns an empty identities array when the email is already registered
      // (and suppresses sending a duplicate verification email).
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return NextResponse.json(
          {
            error:
              "An account with this email already exists. Please sign in or use Continue with Google.",
          },
          { status: 409 }
        );
      }

      const userId = data.user?.id;
      let orgId: string | null = null;

      if (userId) {
        try {
          await prisma.$transaction(async (tx) => {
            const normalizedEmail = String(email).trim().toLowerCase();
            const existing = await tx.user.findUnique({
              where: { email: normalizedEmail },
              select: { id: true },
            });
            if (existing && existing.id !== userId) {
              throw new Error("An account profile already exists for this email.");
            }

            await tx.user.upsert({
              where: { email: normalizedEmail },
              update: { name: String(name).trim() },
              create: {
                id: userId,
                name: String(name).trim(),
                email: normalizedEmail,
                role: "LEARNER",
              },
            });

            if (registerAsInstitute) {
              const organizationNameValue = String(organizationName).trim();
              const slugBase = organizationNameValue
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/(^-|-$)/g, "") || "organization";
              const organization = await tx.organization.create({
                data: {
                  name: organizationNameValue,
                  slug: `${slugBase}-${userId.slice(0, 8)}`,
                  description: String(organizationPurpose).trim() || "Educational Institute",
                  purpose: String(organizationPurpose).trim() || null,
                  status: "PENDING",
                  createdById: userId,
                },
                select: { id: true },
              });
              await tx.user.update({
                where: { id: userId },
                data: { orgId: organization.id },
              });
              orgId = organization.id;
            }
          });
        } catch (profileError) {
          logger.traceError(
            "API:Auth:Signup",
            "Authentication succeeded but profile setup failed",
            profileError,
            { path: "/api/auth/signup", method: "POST", userId }
          );
          return NextResponse.json(
            {
              error:
                "Your authentication account was created, but profile setup did not finish. Please contact support before trying again.",
            },
            { status: 503 }
          );
        }
      }

      const createdUser = userId
        ? { id: userId, name: String(name).trim(), email: String(email).trim().toLowerCase(), role: assignedRole }
        : null;

      const response = NextResponse.json(
        {
          user: createdUser,
          orgId,
          organizationPendingApproval: Boolean(orgId),
          requiresEmailVerification: !data.session,
        },
        { status: 201 }
      );

      if (createdUser && data.session) {
        const token = await signSessionToken(createdUser);
        response.cookies.set(SESSION_COOKIE_NAME, token, {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 24 * 7,
          secure: process.env.NODE_ENV === "production",
        });
      }

      return response;
    }

    // Local fallback when Supabase keys are placeholders
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "Supabase authentication must be configured in production." },
        { status: 503 }
      );
    }
    const { user, error } = createLocalUser({
      name,
      email,
      password,
      role: "LEARNER",
    });

    if (error || !user) {
      return NextResponse.json(
        { error: error || "Could not create account." },
        { status: 409 }
      );
    }

    let localOrgId: string | null = null;
    if (registerAsInstitute) {
      const org = await registerOrganization({
        name: String(organizationName).trim(),
        description: String(organizationPurpose).trim() || "Educational Institute",
        purpose: String(organizationPurpose).trim() || undefined,
        email: user.email,
        createdById: user.id,
      });
      localOrgId = org.id;
      const localProfile = globalStore.usersStore?.find((profile) => profile.id === user.id);
      if (localProfile) localProfile.orgId = org.id;
    }

    const token = await signSessionToken(user);
    const response = NextResponse.json(
      {
        user,
        orgId: localOrgId,
        organizationPendingApproval: Boolean(localOrgId),
        requiresEmailVerification: false,
      },
      { status: 201 }
    );
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      secure: false,
    });

    logger.info("API:Auth:Signup", "Created user account", { email: user.email, role: user.role });
    return response;
  } catch (err) {
    logger.error("API:Auth:Signup", "Signup error", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
