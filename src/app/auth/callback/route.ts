import { createClient } from "@/lib/supabase/server";
import { prisma, isDbAvailable } from "@/lib/prisma";
import { SESSION_COOKIE_NAME, signSessionToken, AuthRole } from "@/lib/auth/session";
import { NextResponse } from "next/server";

const ADMIN_EMAILS = new Set(["vijaydevtester@gmail.com", "admin@quizmania.com"]);

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const redirectTo = searchParams.get("redirectTo") || "/";

  if (code) {
    const supabase = createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data?.user) {
      const email = (data.user.email || "").toLowerCase();
      const fallbackName =
        (data.user.user_metadata?.full_name as string) ||
        (data.user.user_metadata?.name as string) ||
        email.split("@")[0] ||
        "Learner";
      const isAdminEmail = ADMIN_EMAILS.has(email);
      let resolvedUser = {
        id: data.user.id,
        name: fallbackName,
        email,
        role: (isAdminEmail
          ? "SUPER_ADMIN"
          : (data.user.user_metadata?.role as AuthRole) || "LEARNER") as AuthRole,
      };

      if (isDbAvailable() && email) {
        try {
          const dbUser = await prisma.user.upsert({
            where: { email },
            update: {
              id: data.user.id,
              ...(isAdminEmail ? { role: "SUPER_ADMIN" } : {}),
            },
            create: {
              id: data.user.id,
              name: fallbackName,
              email,
              role: isAdminEmail ? "SUPER_ADMIN" : resolvedUser.role,
            },
            select: { id: true, name: true, email: true, role: true },
          });
          resolvedUser = {
            id: dbUser.id,
            name: dbUser.name || fallbackName,
            email: dbUser.email,
            role: dbUser.role as AuthRole,
          };
        } catch {
          // Non-blocking profile sync
        }
      }

      const response = NextResponse.redirect(`${origin}${redirectTo}`);
      const token = await signSessionToken(resolvedUser);
      response.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      return response;
    }
  }

  // Return to login page on error
  return NextResponse.redirect(`${origin}/login?error=auth_failed`);
}
