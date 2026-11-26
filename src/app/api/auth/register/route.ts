import { NextRequest, NextResponse } from "next/server";
import { prisma, isDbAvailable, markDbStatus } from "@/lib/prisma";
import { globalStore } from "@/lib/data/db";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, email, role } = body;
    const defaultUser = { role: "LEARNER" as const };
    const assignedRole =
      role === "CREATOR" || role === "SUPER_ADMIN"
        ? role
        : defaultUser.role;

    if (!id || !name || !email) {
      return NextResponse.json(
        { error: "Missing required fields: id, name, email" },
        { status: 400 }
      );
    }

    if (isDbAvailable()) {
      try {
        // Check if user already exists
        const existingUser = await prisma.user.findUnique({
          where: { email },
        });

        if (existingUser) {
          return NextResponse.json(
            { error: "User already exists" },
            { status: 409 }
          );
        }

        // Create user with LEARNER role (default)
        const user = await prisma.user.create({
          data: {
            id,
            name,
            email,
            role: assignedRole,
          },
        });

        return NextResponse.json({ user }, { status: 201 });
      } catch {
        markDbStatus(false);
      }
    }

    // In-memory fallback
    if (!globalStore.usersStore) {
      globalStore.usersStore = [];
    }
    const existing = globalStore.usersStore.find((u) => u.email === email);
    if (existing) {
      return NextResponse.json(
        { error: "User already exists" },
        { status: 409 }
      );
    }

    const newUser = {
      id,
      name,
      email,
      role: assignedRole,
      createdAt: new Date().toISOString(),
    };
    globalStore.usersStore.push(newUser);

    return NextResponse.json({ user: newUser }, { status: 201 });
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
