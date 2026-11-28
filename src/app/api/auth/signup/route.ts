import { NextRequest, NextResponse } from "next/server";
import { createLocalUser } from "@/lib/auth/users";
import {
  AuthRole,
  isSupabaseConfigured,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { prisma, isDbAvailable } from "@/lib/prisma";
import { registerOrganization } from "@/lib/data/db";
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

    // Security: Public registration NEVER allows SUPER_ADMIN.
    // Default role is LEARNER (Student); if registering as Institute, role is CREATOR (Teacher).
    const assignedRole: AuthRole = registerAsInstitute ? "CREATOR" : "LEARNER";

    if (isSupabaseConfigured()) {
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
        if (isDbAvailable()) {
          await prisma.user
            .upsert({
              where: { email: String(email).trim().toLowerCase() },
              update: { name: String(name).trim() },
              create: {
                id: userId,
                name: String(name).trim(),
                email: String(email).trim().toLowerCase(),
                role: assignedRole,
              },
            })
            .catch(() => {});
        }

        if (registerAsInstitute) {
          const org = await registerOrganization({
            name: String(organizationName).trim(),
            description: String(organizationPurpose).trim() || "Educational Institute",
            purpose: String(organizationPurpose).trim() || undefined,
            email: String(email).trim().toLowerCase(),
            createdById: userId,
          });
          orgId = org.id;
          if (isDbAvailable()) {
            await prisma.user
              .update({ where: { id: userId }, data: { orgId } })
              .catch(() => {});
          }
        }
      }

      const createdUser = userId
        ? { id: userId, name: String(name).trim(), email: String(email).trim().toLowerCase(), role: assignedRole }
        : null;

      const response = NextResponse.json(
        {
          user: createdUser,
          orgId,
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
      role: assignedRole,
    });

    if (error || !user) {
      return NextResponse.json(
        { error: error || "Could not create account." },
        { status: 409 }
      );
    }

    if (registerAsInstitute) {
      await registerOrganization({
        name: String(organizationName).trim(),
        description: String(organizationPurpose).trim() || "Educational Institute",
        purpose: String(organizationPurpose).trim() || undefined,
        email: user.email,
        createdById: user.id,
      });
    }

    const token = await signSessionToken(user);
    const response = NextResponse.json(
      { user, requiresEmailVerification: false },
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
