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
import { globalStore } from "@/lib/data/db";

export interface AuthenticatedUser extends SessionUser {
  orgId?: string | null;
}

/**
 * Resolves the authenticated user from a signed session or Supabase Auth,
 * using the database as the role and account-status authority.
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
          role: "LEARNER",
        };
      }
    } catch {
      sessionUser = null;
    }
  }

  if (!sessionUser) return null;

  if (isSupabaseConfigured() && !isDbAvailable()) return null;

  // Database profiles are authoritative for status, role, and organization membership.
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
      if (!dbUser || dbUser.status === "SUSPENDED") return null;
      return {
        ...sessionUser,
        id: dbUser.id,
        name: dbUser.name || sessionUser.name,
        role: dbUser.role,
        orgId: dbUser.orgId,
      };
    } catch {
      return null;
    }
  }

  if (isSupabaseConfigured()) return null;

  const localUser = globalStore.usersStore?.find((user) => user.id === sessionUser!.id);
  if (!localUser || localUser.status === "SUSPENDED") return null;
  if (
    localUser.role !== "LEARNER" &&
    localUser.role !== "CREATOR" &&
    localUser.role !== "SUPER_ADMIN"
  ) {
    return null;
  }
  return {
    ...sessionUser,
    name: localUser.name || sessionUser.name,
    role: localUser.role,
  };
}
