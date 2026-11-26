import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/auth/session";
import { getAuthenticatedUser } from "@/lib/auth/server-user";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  return NextResponse.json({
    user,
    mode: isSupabaseConfigured() ? "supabase" : "local",
  });
}
