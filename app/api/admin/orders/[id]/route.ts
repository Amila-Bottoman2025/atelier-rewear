import { tryGetReadyDb } from "@/lib/db";
import { readJson } from "@/lib/http";
import { cancelOrder } from "@/lib/orders";
import { isAdminRequest, isSameOrigin, jsonError, jsonOk } from "@/lib/security";
import { z } from "zod";

export const dynamic = "force-dynamic";

const actionSchema = z.object({ action: z.enum(["fulfill", "cancel"]) });

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(request)) return jsonError(403, "Cross-origin request blocked");
  if (!(await isAdminRequest(request))) return jsonError(401, "Sign in to manage orders.");
  const db = await tryGetReadyDb();
  if (!db) return jsonError(503, "Database unavailable");

  const parsed = actionSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError(400, "Unknown action");

  const { id } = await context.params;
  const now = new Date().toISOString();

  if (parsed.data.action === "fulfill") {
    const result = await db.prepare("UPDATE orders SET status = 'fulfilled', updated_at = ? WHERE id = ? AND status = 'paid'").bind(now, id).run();
    if ((result.meta?.changes ?? 0) !== 1) return jsonError(409, "Only paid orders can be marked as shipped.");
    return jsonOk({ id, status: "fulfilled" });
  }

  await cancelOrder(db, id);
  return jsonOk({ id, status: "cancelled" });
}
