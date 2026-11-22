import { NextResponse } from "next/server";
import { getAdminOverview } from "@/lib/data/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const overview = await getAdminOverview();
    return NextResponse.json(overview);
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch admin overview" },
      { status: 500 }
    );
  }
}
