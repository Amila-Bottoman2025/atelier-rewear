import { tryGetReadyDb } from "@/lib/db";
import { enforceRateLimit, jsonRateLimited, readJson } from "@/lib/http";
import { getClientIp, hashIp, isSameOrigin, jsonError, jsonOk } from "@/lib/security";
import { contactSchema, formatZodError } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError(403, "Cross-origin request blocked");

  const db = await tryGetReadyDb();
  const limit = await enforceRateLimit(db, "contact", request, 3, 900);
  if (!limit.allowed) return jsonRateLimited(limit);

  const parsed = contactSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError(400, formatZodError(parsed.error));

  if (parsed.data.company) return jsonOk({ message: "Message received." });
  if (!db) return jsonError(503, "Messages are not available right now. Please send a DM on Instagram instead.");

  const now = new Date().toISOString();
  await db
    .prepare("INSERT INTO contact_messages (name, email, subject, message, created_at, ip_hash) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(parsed.data.name, parsed.data.email, parsed.data.subject, parsed.data.message, now, await hashIp(getClientIp(request)))
    .run();

  return jsonOk({ message: "Message received. We will reply by email. Response times are confirmed on Instagram." });
}
