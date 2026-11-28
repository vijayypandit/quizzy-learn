import { createClient } from "@/lib/supabase/server";
import { prisma, isDbAvailable } from "@/lib/prisma";
import { SESSION_COOKIE_NAME, signSessionToken, AuthRole } from "@/lib/auth/session";
import { logger } from "@/lib/logger";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const requestedRedirect = searchParams.get("redirectTo");

  if (code) {
    const supabase = createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      logger.traceError("API:Auth:Callback", "OAuth code exchange failed", error, {
        path: "/auth/callback",
        method: "GET",
      });
    }
    if (!error && data?.user) {
      const email = (data.user.email || "").toLowerCase();
      const fallbackName =
        (data.user.user_metadata?.full_name as string) ||
        (data.user.user_metadata?.name as string) ||
        email.split("@")[0] ||
        "Learner";
      if (!email || !isDbAvailable()) {
        return NextResponse.redirect(`${origin}/login?error=profile_unavailable`);
      }

      let resolvedUser: { id: string; name: string; email: string; role: AuthRole };
      try {
        const dbUser = await prisma.user.upsert({
          where: { email },
          update: { name: fallbackName },
          create: {
            id: data.user.id,
            name: fallbackName,
            email,
            role: "LEARNER",
          },
          select: { id: true, name: true, email: true, role: true, status: true },
        });
        if (dbUser.status === "SUSPENDED") {
          return NextResponse.redirect(`${origin}/login?error=account_suspended`);
        }
        resolvedUser = {
          id: dbUser.id,
          name: dbUser.name || fallbackName,
          email: dbUser.email,
          role: dbUser.role as AuthRole,
        };
      } catch (dbErr) {
        logger.traceError("API:Auth:Callback", "Trusted profile lookup failed", dbErr, {
          path: "/auth/callback",
          method: "GET",
          userId: data.user.id,
        });
        return NextResponse.redirect(`${origin}/login?error=profile_unavailable`);
      }

      const defaultDest =
        resolvedUser.role === "SUPER_ADMIN"
          ? "/admin"
          : resolvedUser.role === "CREATOR"
          ? "/dashboard"
          : "/";
      const finalRedirect =
        requestedRedirect && requestedRedirect !== "/" && requestedRedirect.startsWith("/") && !requestedRedirect.startsWith("//")
          ? requestedRedirect
          : defaultDest;

      const response = NextResponse.redirect(`${origin}${finalRedirect}`);
      const token = await signSessionToken(resolvedUser);
      response.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
        secure: process.env.NODE_ENV === "production",
      });
      logger.info("API:Auth:Callback", "OAuth/Email callback succeeded", {
        email: resolvedUser.email,
        role: resolvedUser.role,
        redirectTo: finalRedirect,
      });
      return response;
    }
  }

  // Return to login page on error
  return NextResponse.redirect(`${origin}/login?error=auth_failed`);
}
