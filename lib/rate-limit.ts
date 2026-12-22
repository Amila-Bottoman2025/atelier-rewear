import type { D1Database } from "./d1";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Fixed-window limiter stored in D1. One atomic upsert per call, so limits
 * hold across isolates and regions.
 */
export async function checkRateLimit(
  db: D1Database,
  bucket: string,
  subject: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const now = Math.floor(Date.now() / 1000);
  const row = await db
    .prepare(
      `INSERT INTO rate_limits (bucket, subject, count, window_start)
       VALUES (?, ?, 1, ?)
       ON CONFLICT(bucket, subject) DO UPDATE SET
         count = CASE WHEN rate_limits.window_start <= ? - ? THEN 1 ELSE rate_limits.count + 1 END,
         window_start = CASE WHEN rate_limits.window_start <= ? - ? THEN ? ELSE rate_limits.window_start END
       RETURNING count, window_start`,
    )
    .bind(bucket, subject, now, now, windowSeconds, now, windowSeconds, now)
    .first<{ count: number; window_start: number }>();

  const count = Number(row?.count ?? 1);
  const windowStart = Number(row?.window_start ?? now);
  const retryAfterSeconds = Math.max(1, windowStart + windowSeconds - now);
  return {
    allowed: count <= limit,
    remaining: Math.max(0, limit - count),
    retryAfterSeconds,
  };
}

/**
 * Fallback limiter for when D1 is not bound (local preview without wrangler).
 * Bounded so a long-lived process cannot grow without limit.
 */
const memory = new Map<string, { count: number; start: number }>();

export function checkMemoryRateLimit(bucket: string, subject: string, limit: number, windowSeconds: number): RateLimitResult {
  const now = Math.floor(Date.now() / 1000);
  const key = `${bucket}:${subject}`;
  const current = memory.get(key);
  let entry = current && current.start > now - windowSeconds ? current : { count: 0, start: now };
  entry = { count: entry.count + 1, start: entry.start };
  if (memory.size > 5000) memory.clear();
  memory.set(key, entry);
  return {
    allowed: entry.count <= limit,
    remaining: Math.max(0, limit - entry.count),
    retryAfterSeconds: Math.max(1, entry.start + windowSeconds - now),
  };
}
