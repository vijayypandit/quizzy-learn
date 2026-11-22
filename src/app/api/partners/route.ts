import { NextResponse } from "next/server";
import { getFeaturedOrganizations } from "@/lib/data/db";

export async function GET() {
  try {
    const organizations = await getFeaturedOrganizations();
    return NextResponse.json({ organizations });
  } catch (error) {
    console.error("Error fetching partners:", error);
    return NextResponse.json(
      { error: "Failed to fetch partners" },
      { status: 500 }
    );
  }
}
