import { NextRequest, NextResponse } from "next/server";
import { updateOrganizationStatus } from "@/lib/data/db";

export const dynamic = "force-dynamic";

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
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
