import { NextRequest, NextResponse } from "next/server";
import { registerOrganization, getAdminOverview } from "@/lib/data/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const overview = await getAdminOverview();
    return NextResponse.json({ organizations: overview.organizations });
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch organizations" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, email, logo } = body;

    if (!name || !email) {
      return NextResponse.json(
        { error: "Organization Name and Email are required" },
        { status: 400 }
      );
    }

    const org = await registerOrganization({
      name,
      description: description || "",
      email,
      logo,
    });

    return NextResponse.json({ organization: org }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to register organization" },
      { status: 500 }
    );
  }
}
