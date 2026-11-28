import { NextResponse } from "next/server";
import { getFeaturedOrganizations } from "@/lib/data/db";
import { logger } from "@/lib/logger";

export async function GET() {
  try {
    const organizations = await getFeaturedOrganizations();
    return NextResponse.json({ organizations });
  } catch (error) {
    const traceId = logger.traceError("API:Partners", "Error fetching partners", error, {
      path: "/api/partners",
      method: "GET",
    });
    return NextResponse.json(
      { error: "Failed to fetch partners", traceId },
      { status: 500 }
    );
  }
}
