import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  dbHealthy?: boolean;
  lastHealthCheck?: number;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

/**
 * Fast check to verify whether a real, reachable PostgreSQL database is configured.
 * Prevents 7+ second TCP timeouts on placeholder URLs (like Supabase template values).
 */
export function isDbAvailable(): boolean {
  const url = process.env.DATABASE_URL;
  if (!url) return false;

  // Unconfigured template / mock placeholders
  if (
    url.includes("your-project") ||
    url.includes("your-password") ||
    url.includes("YOUR-DATABASE-PASSWORD") ||
    url.includes("example.com") ||
    url.includes("placeholder")
  ) {
    return false;
  }

  // Circuit breaker: if recent connection attempt failed, pause DB attempts for 60 seconds
  if (
    globalForPrisma.dbHealthy === false &&
    Date.now() - (globalForPrisma.lastHealthCheck || 0) < 60000
  ) {
    return false;
  }

  return true;
}

export function markDbStatus(healthy: boolean): void {
  globalForPrisma.dbHealthy = healthy;
  globalForPrisma.lastHealthCheck = Date.now();
}
