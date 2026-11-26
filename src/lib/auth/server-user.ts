import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import {
  isSupabaseConfigured,
  SESSION_COOKIE_NAME,
  SessionUser,
  verifySessionToken,
} from "./session";
import { createClient } from "@/lib/supabase/server";
import { prisma, isDbAvailable } from "@/lib/prisma";

export interface AuthenticatedUser extends SessionUser {
  orgId?: string | null;
}

/**
 * Resolves the authenticated user on the server from either the signed qm-session cookie
 * or Supabase Auth cookies, enriched with DB role/orgId when available.
 */
export async function getAuthenticatedUser(
  request?: NextRequest
): Promise<AuthenticatedUser | null> {
  let token: string | undefined;

  if (request) {
    token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  } else {
    try {
      token = cookies().get(SESSION_COOKIE_NAME)?.value;
    } catch {
      token = undefined;
    }
  }

  let sessionUser = await verifySessionToken(token);

  if (!sessionUser && isSupabaseConfigured()) {
    try {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      if (data?.user) {
        sessionUser = {
          id: data.user.id,
          name: (data.user.user_metadata?.name as string) || data.user.email || "User",
          email: data.user.email || "",
          role: (data.user.user_metadata?.role as SessionUser["role"]) || "LEARNER",
        };
      }
    } catch {
      sessionUser = null;
    }
  }

  if (!sessionUser) return null;

  // Enrich with authoritative DB role & orgId if DB is reachable
  if (isDbAvailable()) {
    try {
      const dbUser =
        (await prisma.user.findUnique({
          where: { id: sessionUser.id },
          select: { id: true, role: true, orgId: true, name: true, status: true },
        })) ||
        (sessionUser.email
          ? await prisma.user.findUnique({
              where: { email: sessionUser.email.toLowerCase() },
              select: { id: true, role: true, orgId: true, name: true, status: true },
            })
          : null);
      if (dbUser) {
        if (dbUser.status === "SUSPENDED") return null;
        return {
          ...sessionUser,
          id: dbUser.id,
          name: dbUser.name || sessionUser.name,
          role: dbUser.role,
          orgId: dbUser.orgId,
        };
      }
    } catch {
      // Fallback to verified token claims
    }
  }

  return sessionUser;
}
