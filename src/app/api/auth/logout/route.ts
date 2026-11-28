import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";

export async function POST(request: NextRequest) {
  if (isSupabaseConfigured()) {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch (err) {
      logger.traceError("API:Auth:Logout", "Supabase signOut error", err, {
        path: "/api/auth/logout",
        method: "POST",
      });
    }
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure: process.env.NODE_ENV === "production",
  });

  // Also clear any chunked Supabase auth cookies so logout is always complete
  request.cookies
    .getAll()
    .filter((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token"))
    .forEach((c) => {
      response.cookies.set(c.name, "", {
        path: "/",
        maxAge: 0,
        secure: process.env.NODE_ENV === "production",
      });
    });

  logger.info("API:Auth:Logout", "User signed out");
  return response;
}
