import { NextRequest, NextResponse } from "next/server";
import { updateOrganizationStatus } from "@/lib/data/db";
import { getAuthenticatedUser } from "@/lib/auth/server-user";

export const dynamic = "force-dynamic";

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user || user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Admin access required." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { status } = body;

    if (status !== "APPROVED" && status !== "REJECTED" && status !== "PENDING") {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    const updated = await updateOrganizationStatus(params.id, status);
    if (!updated) {
      return NextResponse.json({ error: "Organization not found" }, { status: 404 });
    }

    return NextResponse.json({ organization: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to update organization status" },
      { status: 500 }
    );
  }
}
