import { NextRequest, NextResponse } from "next/server";
import { getDashboardStats } from "@/lib/data/db";
import { getStudentDashboardData, getTeacherDashboardData } from "@/lib/data/analytics";
import { getAuthenticatedUser } from "@/lib/auth/server-user";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    const userId = user?.id || "learner-default-001";
    const role = user?.role || "LEARNER";

    const [legacyStats, studentData, teacherData] = await Promise.all([
      getDashboardStats(user?.id || "creator-admin-001"),
      getStudentDashboardData(userId),
      role === "CREATOR" || role === "SUPER_ADMIN"
        ? getTeacherDashboardData(userId, role, user?.orgId)
        : Promise.resolve(null),
    ]);

    return NextResponse.json({
      ...legacyStats,
      role,
      user: user ? { id: user.id, name: user.name, email: user.email, role: user.role } : null,
      studentData,
      teacherData,
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);
    return NextResponse.json(
      { error: "Failed to load dashboard statistics" },
      { status: 500 }
    );
  }
}
