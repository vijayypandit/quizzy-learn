import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  isSupabaseConfigured,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth/session";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  // 1. Check built-in signed session cookie first (works in local & hybrid mode)
  const localToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  let user: { id: string; role?: string } | null = await verifySessionToken(localToken);

  // 2. If real Supabase is configured and no local session, verify Supabase auth cookie
  if (!user && isSupabaseConfigured()) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

    const supabase = createServerClient(supabaseUrl, supabaseKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    });

    try {
      const hasAuthCookie = request.cookies
        .getAll()
        .some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token"));

      if (hasAuthCookie) {
        const { data, error } = await supabase.auth.getUser();
        if (!error && data?.user) {
          user = {
            id: data.user.id,
            role: "LEARNER",
          };
        }
      }
    } catch {
      user = null;
    }
  }

  // Protected routes - redirect to login if not authenticated
  const protectedPaths = [
    "/dashboard",
    "/create-quiz",
    "/quiz/",
    "/reports/",
    "/certificate/",
    "/admin",
  ];

  const isProtected = protectedPaths.some((path) =>
    request.nextUrl.pathname.startsWith(path)
  );

  if (isProtected && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirectTo", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  // Enforce Student (LEARNER) permission boundaries:
  // Students cannot access Teacher/Admin quiz creation or organization management routes
  const teacherAdminOnlyPaths = ["/create-quiz", "/organization", "/org/"];
  const isTeacherAdminRoute = teacherAdminOnlyPaths.some((path) =>
    request.nextUrl.pathname.startsWith(path)
  );

  if (user && user.role === "LEARNER" && isTeacherAdminRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.searchParams.set("access", "denied");
    return NextResponse.redirect(url);
  }

  if (user && (request.nextUrl.pathname === "/login" || request.nextUrl.pathname === "/signup")) {
    const url = request.nextUrl.clone();
    url.pathname =
      user.role === "SUPER_ADMIN"
        ? "/admin"
        : user.role === "CREATOR"
        ? "/dashboard"
        : "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
