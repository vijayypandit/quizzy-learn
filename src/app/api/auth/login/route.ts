import { NextRequest, NextResponse } from "next/server";
import { authenticateLocalUser } from "@/lib/auth/users";
import {
  AuthRole,
  isSupabaseConfigured,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { prisma, isDbAvailable } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { logger } from "@/lib/logger";

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const ip = getClientIp(request);
    const normalizedInputEmail = String(email).trim().toLowerCase();
    const rl = await checkRateLimit(`login:${ip}:${normalizedInputEmail}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      logger.warn("API:Auth:Login", "Rate limit exceeded", { ip, email: normalizedInputEmail });
      return NextResponse.json(
        { error: `Too many login attempts. Please try again in ${rl.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    if (isSupabaseConfigured()) {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error && error.message.toLowerCase().includes("email not confirmed")) {
        return NextResponse.json(
          {
            error:
              "Please verify your email address before signing in. Check your inbox for the verification link.",
          },
          { status: 403 }
        );
      }
      if (!error && data.user) {
        const normalizedEmail = (data.user.email || email).trim().toLowerCase();
        let user = {
          id: data.user.id,
          name: (data.user.user_metadata?.name as string) || normalizedEmail,
          email: normalizedEmail,
          role: "LEARNER" as AuthRole,
        };

        if (!isDbAvailable()) {
          return NextResponse.json(
            { error: "Account authorization is temporarily unavailable." },
            { status: 503 }
          );
        }
        try {
          const dbUser = await prisma.user.findFirst({
            where: { OR: [{ id: data.user.id }, { email: normalizedEmail }] },
            select: { id: true, name: true, email: true, role: true, status: true },
          });
          if (!dbUser) {
            return NextResponse.json(
              { error: "Account profile is not configured. Please contact support." },
              { status: 403 }
            );
          }
          if (dbUser.status === "SUSPENDED") {
            logger.warn("API:Auth:Login", "Suspended account attempted login", { email: normalizedEmail });
            return NextResponse.json(
              { error: "Your account has been suspended. Please contact support." },
              { status: 403 }
            );
          }
          user = {
            id: dbUser.id,
            name: dbUser.name || user.name,
            email: dbUser.email,
            role: dbUser.role as AuthRole,
          };
        } catch (dbErr) {
          logger.traceError("API:Auth:Login", "Database role lookup failed", dbErr, {
            path: "/api/auth/login",
            method: "POST",
          });
          return NextResponse.json(
            { error: "Account authorization is temporarily unavailable." },
            { status: 503 }
          );
        }

        const token = await signSessionToken(user);
        const response = NextResponse.json({ user });
        response.cookies.set(SESSION_COOKIE_NAME, token, {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 24 * 7,
          secure: process.env.NODE_ENV === "production",
        });
        logger.info("API:Auth:Login", "Supabase login succeeded", { email: user.email, role: user.role });
        return response;
      }
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    // Local / built-in session auth fallback
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "Local authentication is disabled in production." },
        { status: 503 }
      );
    }
    const { user, error } = authenticateLocalUser(email, password);
    if (error || !user) {
      logger.warn("API:Auth:Login", "Login failed", { email });
      return NextResponse.json(
        { error: error || "Invalid email or password." },
        { status: 401 }
      );
    }

    const token = await signSessionToken(user);
    const response = NextResponse.json({ user });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      secure: false,
    });

    logger.info("API:Auth:Login", "Local session login succeeded", { email: user.email, role: user.role });
    return response;
  } catch (err) {
    const traceId = logger.traceError("API:Auth:Login", "Unexpected login error", err, {
      path: "/api/auth/login",
      method: "POST",
    });
    return NextResponse.json({ error: "Internal server error", traceId }, { status: 500 });
  }
}
