import { getEnvVar } from "./env";

const SESSION_COOKIE = "aw_admin";
const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours

export function getClientIp(request: Request): string {
  const cf = request.headers.get("cf-connecting-ip");
  if (cf) return cf.trim();
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

/** One-way hash so rate limits and signups never store raw IP addresses. */
export async function hashIp(ip: string): Promise<string> {
  const data = new TextEncoder().encode(`atelier-rewear:ip:${ip}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .slice(0, 12)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Rejects cross-site writes. Browsers send Origin on same-origin POST/PATCH/DELETE
 * fetches and form posts; a missing or foreign Origin is treated as untrusted.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  let expected: string;
  try {
    expected = new URL(request.url).origin;
  } catch {
    return false;
  }
  if (origin) return origin === expected;
  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).origin === expected;
    } catch {
      return false;
    }
  }
  return false;
}

export function jsonError(status: number, error: string, extra?: Record<string, unknown>): Response {
  return Response.json({ success: false, error, ...extra }, { status, headers: { "Cache-Control": "no-store" } });
}

export function jsonOk(data: unknown, status = 200): Response {
  return Response.json({ success: true, data }, { status, headers: { "Cache-Control": "no-store" } });
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ]);
}

async function sign(value: string, secret: string): Promise<string> {
  const key = await hmacKey(secret);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return toBase64Url(new Uint8Array(signature));
}

async function sessionSecret(): Promise<string | null> {
  const password = await getEnvVar("ADMIN_PASSWORD");
  if (!password) return null;
  const explicit = await getEnvVar("ADMIN_SESSION_SECRET");
  if (explicit) return explicit;
  // Derive a signing key from the password so one secret is enough to run admin.
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`atelier-admin-session:${password}`));
  return toBase64Url(new Uint8Array(digest));
}

export async function adminIsConfigured(): Promise<boolean> {
  return (await getEnvVar("ADMIN_PASSWORD")) !== undefined;
}

export async function verifyAdminPassword(candidate: string): Promise<boolean> {
  const expected = await getEnvVar("ADMIN_PASSWORD");
  if (!expected) return false;
  // Compare fixed-length digests so the comparison does not leak length.
  const [a, b] = await Promise.all([sha256Hex(candidate), sha256Hex(expected)]);
  return constantTimeEqual(a, b);
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function createAdminSession(): Promise<string | null> {
  const secret = await sessionSecret();
  if (!secret) return null;
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const nonceBytes = crypto.getRandomValues(new Uint8Array(12));
  const nonce = toBase64Url(nonceBytes);
  const payload = `v1.${exp}.${nonce}`;
  const signature = await sign(payload, secret);
  return `${payload}.${signature}`;
}

export async function verifyAdminSession(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const secret = await sessionSecret();
  if (!secret) return false;
  const parts = token.split(".");
  if (parts.length !== 4 || parts[0] !== "v1") return false;
  const exp = Number(parts[1]);
  if (!Number.isFinite(exp) || exp * 1000 < Date.now()) return false;
  const expected = await sign(`${parts[0]}.${parts[1]}.${parts[2]}`, secret);
  return constantTimeEqual(expected, parts[3]);
}

function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get("cookie");
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return undefined;
}

export async function isAdminRequest(request: Request): Promise<boolean> {
  return verifyAdminSession(readCookie(request, SESSION_COOKIE));
}

export function adminCookie(token: string): string {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_TTL_SECONDS}`;
}

export function clearAdminCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

export { SESSION_TTL_SECONDS };
