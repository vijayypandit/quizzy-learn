import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { globalStore } from "@/lib/data/db";
import type { AuthRole, SessionUser } from "./session";

export interface StoredAuthUser extends SessionUser {
  passwordHash?: string;
  createdAt: string;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derivedBuf = scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return timingSafeEqual(keyBuf, derivedBuf);
}

const DEMO_PASSWORDS: Record<string, string> = {
  "admin@quizmania.com": "admin123",
  "faculty@vijayclasses.com": "teacher123",
  "rahul@example.com": "student123",
  "priya@example.com": "student123",
};

function ensureUsersStore(): StoredAuthUser[] {
  if (!globalStore.usersStore) {
    globalStore.usersStore = [];
  }
  const store = globalStore.usersStore as StoredAuthUser[];
  // Lazily attach password hashes to seeded accounts
  for (const user of store) {
    if (!user.passwordHash && DEMO_PASSWORDS[user.email]) {
      user.passwordHash = hashPassword(DEMO_PASSWORDS[user.email]);
    }
  }
  return store;
}

export function findUserByEmail(email: string): StoredAuthUser | undefined {
  const normalized = email.trim().toLowerCase();
  return ensureUsersStore().find((u) => u.email.toLowerCase() === normalized);
}

export function createLocalUser(input: {
  name: string;
  email: string;
  password: string;
  role?: AuthRole;
}): { user?: SessionUser; error?: string } {
  if (process.env.NODE_ENV === "production") {
    return { error: "Local authentication is disabled in production." };
  }
  const normalizedEmail = input.email.trim().toLowerCase();
  if (findUserByEmail(normalizedEmail)) {
    return { error: "An account with this email already exists." };
  }

  const allowedRole: AuthRole = input.role === "CREATOR" ? "CREATOR" : "LEARNER";

  const newUser: StoredAuthUser = {
    id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: input.name.trim(),
    email: normalizedEmail,
    role: allowedRole,
    passwordHash: hashPassword(input.password),
    createdAt: new Date().toISOString(),
  };

  ensureUsersStore().push(newUser);
  return {
    user: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
    },
  };
}

export function authenticateLocalUser(
  email: string,
  password: string
): { user?: SessionUser; error?: string } {
  if (process.env.NODE_ENV === "production") {
    return { error: "Local authentication is disabled in production." };
  }
  const user = findUserByEmail(email);
  if (!user || !user.passwordHash) {
    return { error: "Invalid email or password." };
  }
  if (!verifyPassword(password, user.passwordHash)) {
    return { error: "Invalid email or password." };
  }
  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role as AuthRole,
    },
  };
}
