import type { D1Database } from "./d1";
import { checkMemoryRateLimit, checkRateLimit, type RateLimitResult } from "./rate-limit";
import { getClientIp, hashIp } from "./security";

/** Rate limit keyed by a hash of the client IP. Uses D1 when bound, memory otherwise. */
export async function enforceRateLimit(
  db: D1Database | null,
  bucket: string,
  request: Request,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const subject = await hashIp(getClientIp(request));
  return db ? checkRateLimit(db, bucket, subject, limit, windowSeconds) : checkMemoryRateLimit(bucket, subject, limit, windowSeconds);
}

export function jsonRateLimited(result: RateLimitResult): Response {
  return Response.json(
    { success: false, error: "Too many requests. Please wait a moment and try again." },
    { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": String(result.retryAfterSeconds) } },
  );
}

export function jsonWithHeaders(data: unknown, headers: Record<string, string>, status = 200): Response {
  return new Response(JSON.stringify({ success: true, data }), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });
}

export async function readJson(request: Request): Promise<unknown> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) return null;
  try {
    return await request.json();
  } catch {
    return null;
  }
}
