import { NextRequest, NextResponse } from "next/server";
import { getStudentDashboardData, getTeacherDashboardData } from "@/lib/data/analytics";
import { getAuthenticatedUser } from "@/lib/auth/server-user";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    const userId = user?.id || "learner-default-001";
    const role = user?.role || "LEARNER";

    const [studentData, teacherData] = await Promise.all([
      role === "LEARNER" || role === "SUPER_ADMIN"
        ? getStudentDashboardData(userId)
        : Promise.resolve(null),
      role === "CREATOR" || role === "SUPER_ADMIN"
        ? getTeacherDashboardData(userId, role, user?.orgId)
        : Promise.resolve(null),
    ]);

    return NextResponse.json({
      role,
      user: user ? { id: user.id, name: user.name, email: user.email, role: user.role } : null,
      studentData,
      teacherData,
    });
  } catch (error) {
    const traceId = logger.traceError("API:Dashboard:Stats", "Failed to load dashboard statistics", error, {
      path: "/api/dashboard/stats",
      method: "GET",
    });
    return NextResponse.json(
      { error: "Failed to load dashboard statistics", traceId },
      { status: 500 }
    );
  }
}
