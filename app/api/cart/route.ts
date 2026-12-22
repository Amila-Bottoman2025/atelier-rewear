import { z } from "zod";
import { listActiveProducts } from "@/lib/catalog";
import { tryGetReadyDb } from "@/lib/db";
import { jsonError, jsonOk, isSameOrigin } from "@/lib/security";
import { readSettings } from "@/lib/settings";
import { DEFAULT_SETTINGS } from "@/lib/store-defaults";
import type { CartLine } from "@/lib/cart";

export const dynamic = "force-dynamic";

const cartRequestSchema = z.object({
  items: z
    .array(z.object({ productId: z.string().trim().min(1).max(40), quantity: z.number().int().min(1).max(5) }))
    .max(40)
    .default([]),
});

/** Re-prices the browser's cart against live stock and returns current store settings. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError(403, "Cross-origin request blocked");
  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  const parsed = cartRequestSchema.safeParse(body);
  if (!parsed.success) return jsonError(400, "Invalid cart");

  const db = await tryGetReadyDb();
  const { products } = await listActiveProducts();
  const settings = db ? await readSettings(db) : DEFAULT_SETTINGS;
  const byId = new Map(products.map((p) => [p.id, p]));

  const lines: CartLine[] = [];
  let removed = 0;
  const seen = new Set<string>();
  for (const item of parsed.data.items) {
    if (seen.has(item.productId)) continue;
    seen.add(item.productId);
    const product = byId.get(item.productId);
    if (!product || product.stock < 1) {
      removed += 1;
      continue;
    }
    lines.push({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      brand: product.brand,
      priceCents: product.priceCents,
      image: product.images[0] ?? null,
      size: product.size,
      quantity: 1,
      maxQuantity: Math.min(1, product.stock),
    });
  }

  return jsonOk({ lines, settings, removed });
}
