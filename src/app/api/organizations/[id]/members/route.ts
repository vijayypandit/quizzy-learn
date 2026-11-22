import { NextRequest, NextResponse } from "next/server";
import { inviteOrganizationMember } from "@/lib/data/db";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const member = await inviteOrganizationMember(params.id, email);
    return NextResponse.json({ member }, { status: 201 });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Failed to invite member";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
