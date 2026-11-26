import { NextRequest, NextResponse } from "next/server";
import { authenticateLocalUser } from "@/lib/auth/users";
import {
  isSupabaseConfigured,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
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
        const user = {
          id: data.user.id,
          name: (data.user.user_metadata?.name as string) || data.user.email || "User",
          email: data.user.email || email,
          role: (data.user.user_metadata?.role as "LEARNER" | "CREATOR" | "SUPER_ADMIN") || "LEARNER",
        };
        const token = await signSessionToken(user);
        const response = NextResponse.json({ user });
        response.cookies.set(SESSION_COOKIE_NAME, token, {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 24 * 7,
        });
        logger.info("API:Auth:Login", "Supabase login succeeded", { email: user.email, role: user.role });
        return response;
      }
      // Fall through to local demo/seeded account check if Supabase login did not match
    }

    // Local / built-in session auth fallback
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
    });

    logger.info("API:Auth:Login", "Local session login succeeded", { email: user.email, role: user.role });
    return response;
  } catch (err) {
    logger.error("API:Auth:Login", "Login error", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
