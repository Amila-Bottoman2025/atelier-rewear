import { tryGetReadyDb } from "@/lib/db";
import { getOrderByReference } from "@/lib/orders";
import { jsonError, jsonOk } from "@/lib/security";

export const dynamic = "force-dynamic";

const REFERENCE_PATTERN = /^AW-[A-Z0-9]{6}$/;

/** Minimal status lookup for the order page. It never returns personal details. */
export async function GET(_request: Request, context: { params: Promise<{ reference: string }> }) {
  const { reference } = await context.params;
  const normalised = reference.trim().toUpperCase();
  if (!REFERENCE_PATTERN.test(normalised)) return jsonError(400, "Invalid order reference");
  const db = await tryGetReadyDb();
  if (!db) return jsonError(503, "Orders are not available right now");
  const order = await getOrderByReference(db, normalised);
  if (!order) return jsonError(404, "Order not found");
  return jsonOk({ reference: order.reference, status: order.status, paidAt: order.paidAt });
}
