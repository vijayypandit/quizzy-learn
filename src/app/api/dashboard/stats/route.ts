import { NextRequest, NextResponse } from "next/server";
import { getStudentDashboardData, getTeacherDashboardData } from "@/lib/data/analytics";
import { getAuthenticatedUser } from "@/lib/auth/server-user";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    const userId = user.id;
    const role = user.role;

    const [studentData, teacherData] = await Promise.all([
      role === "LEARNER" || role === "SUPER_ADMIN"
        ? getStudentDashboardData(userId, role)
        : Promise.resolve(null),
      role === "CREATOR" || role === "SUPER_ADMIN"
        ? getTeacherDashboardData(userId, role, user?.orgId)
        : Promise.resolve(null),
    ]);

    return NextResponse.json({
      role,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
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
