export type AuthRole = "LEARNER" | "CREATOR" | "SUPER_ADMIN";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: AuthRole;
}

export const SESSION_COOKIE_NAME = "qm-session";

/**
 * Checks whether real Supabase credentials are configured in the environment.
 * Returns false when placeholder/template values are present.
 */
export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return false;
  if (
    url.includes("your-project") ||
    url.includes("placeholder") ||
    key.includes("your-anon-key") ||
    key.includes("placeholder")
  ) {
    return false;
  }
  return true;
}

export function getSessionSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET?.trim();
  if (!secret || secret.length < 32 || /your-|placeholder|change-in-production/i.test(secret)) {
    throw new Error("Configure NEXTAUTH_SECRET with a random value of at least 32 characters.");
  }
  return secret;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const pad = str.length % 4 === 0 ? "" : "=".repeat(4 - (str.length % 4));
  const b64 = str.replace(/-/g, "+").replace(/_/g, "/") + pad;
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function importHmacKey(): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    enc.encode(getSessionSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

/**
 * Signs a SessionUser payload using Web Crypto HMAC-SHA256 (works in both Node & Edge).
 */
export async function signSessionToken(user: SessionUser, ttlSeconds = 60 * 60 * 24 * 7): Promise<string> {
  const payload = {
    ...user,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const enc = new TextEncoder();
  const data = toBase64Url(enc.encode(JSON.stringify(payload)));
  const key = await importHmacKey();
  const sigBuffer = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  const sig = toBase64Url(new Uint8Array(sigBuffer));
  return `${data}.${sig}`;
}

/**
 * Verifies a signed session token and returns the SessionUser or null if invalid/expired.
 */
export async function verifySessionToken(token: string | undefined): Promise<SessionUser | null> {
  if (!token || !token.includes(".")) return null;
  try {
    const [data, sig] = token.split(".");
    if (!data || !sig) return null;

    const enc = new TextEncoder();
    const key = await importHmacKey();
    const sigBytes = fromBase64Url(sig);
    const sigArrayBuffer = sigBytes.buffer.slice(sigBytes.byteOffset, sigBytes.byteOffset + sigBytes.byteLength) as ArrayBuffer;
    const valid = await crypto.subtle.verify("HMAC", key, sigArrayBuffer, enc.encode(data));
    if (!valid) return null;

    const decoded = new TextDecoder().decode(fromBase64Url(data));
    const parsed = JSON.parse(decoded) as Partial<SessionUser> & { exp?: number };
    if (
      typeof parsed.id !== "string" ||
      typeof parsed.name !== "string" ||
      typeof parsed.email !== "string" ||
      (parsed.role !== "LEARNER" && parsed.role !== "CREATOR" && parsed.role !== "SUPER_ADMIN") ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return {
      id: parsed.id,
      name: parsed.name,
      email: parsed.email,
      role: parsed.role,
    };
  } catch {
    return null;
  }
}
