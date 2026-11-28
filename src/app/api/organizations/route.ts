import { NextRequest, NextResponse } from "next/server";
import { registerOrganization, getAdminOverview } from "@/lib/data/db";
import { getAuthenticatedUser } from "@/lib/auth/server-user";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user || user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Forbidden: Admin access required." }, { status: 403 });
    }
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
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (user.role === "LEARNER") {
      return NextResponse.json(
        { error: "Forbidden: Creator or admin access required." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { name, description, logo } = body;

    if (!name) {
      return NextResponse.json(
        { error: "Organization Name is required" },
        { status: 400 }
      );
    }

    const org = await registerOrganization({
      name,
      description: description || "",
      email: user.email,
      logo,
      createdById: user.id,
    });

    return NextResponse.json({ organization: org }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to register organization" },
      { status: 500 }
    );
  }
}
