import { tryGetReadyDb } from "@/lib/db";
import { enforceRateLimit, jsonRateLimited, readJson } from "@/lib/http";
import { getClientIp, hashIp, isSameOrigin, jsonError, jsonOk } from "@/lib/security";
import { formatZodError, newsletterSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError(403, "Cross-origin request blocked");

  const db = await tryGetReadyDb();
  const limit = await enforceRateLimit(db, "newsletter", request, 5, 600);
  if (!limit.allowed) return jsonRateLimited(limit);

  const parsed = newsletterSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError(400, formatZodError(parsed.error));

  // Honeypot hit: answer like a success so bots learn nothing.
  if (parsed.data.company) return jsonOk({ message: "You are on the list." });

  if (!db) return jsonError(503, "The mailing list is not available right now. Please try again shortly.");

  const now = new Date().toISOString();
  await db
    .prepare("INSERT OR IGNORE INTO newsletter_subscribers (email, created_at, source, ip_hash) VALUES (?, ?, ?, ?)")
    .bind(parsed.data.email, now, parsed.data.source ?? "home", await hashIp(getClientIp(request)))
    .run();

  return jsonOk({ message: "You are on the list. We will write when new pieces land." });
}
