import { NextRequest, NextResponse } from "next/server";
import { prisma, isDbAvailable, markDbStatus } from "@/lib/prisma";
import { globalStore } from "@/lib/data/db";
import { getAuthenticatedUser } from "@/lib/auth/server-user";
import { logger } from "@/lib/logger";

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user || user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Only admins can manage user status." },
        { status: 403 }
      );
    }

    const { status } = await request.json();
    if (status !== "ACTIVE" && status !== "SUSPENDED") {
      return NextResponse.json(
        { error: "Invalid status. Must be ACTIVE or SUSPENDED." },
        { status: 400 }
      );
    }

    if (isDbAvailable()) {
      try {
        await prisma.user.update({
          where: { id: params.id },
          data: { status },
        });
      } catch {
        markDbStatus(false);
      }
    }

    const memUser = (
      (globalStore.usersStore || []) as Array<{ id: string; status?: string }>
    ).find((u) => u.id === params.id);
    if (memUser) {
      memUser.status = status;
    }

    return NextResponse.json({ ok: true, id: params.id, status });
  } catch (error) {
    const traceId = logger.traceError("API:Admin:UserStatus", "Failed to update user status", error, {
      path: `/api/admin/users/${params.id}/status`,
      method: "PUT",
    });
    return NextResponse.json(
      { error: "Failed to update user status", traceId },
      { status: 500 }
    );
  }
}
