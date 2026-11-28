import { NextRequest, NextResponse } from "next/server";
import { getAdminDashboardData } from "@/lib/data/analytics";
import { getAuthenticatedUser } from "@/lib/auth/server-user";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user || user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Admin access required." },
        { status: 403 }
      );
    }

    const overview = await getAdminDashboardData();
    return NextResponse.json(overview);
  } catch (error) {
    const traceId = logger.traceError("API:Admin:Overview", "Failed to load admin overview", error, {
      path: "/api/admin/overview",
      method: "GET",
    });
    return NextResponse.json(
      { error: "Failed to load admin overview", traceId },
      { status: 500 }
    );
  }
}
