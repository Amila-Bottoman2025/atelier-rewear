import { getProductById } from "@/lib/catalog";
import { tryGetReadyDb } from "@/lib/db";
import { readJson } from "@/lib/http";
import { sanitiseImagePaths, updateProduct } from "@/lib/product-admin";
import { isAdminRequest, isSameOrigin, jsonError, jsonOk } from "@/lib/security";
import { adminProductUpdateSchema, formatZodError } from "@/lib/validation";
import { z } from "zod";

export const dynamic = "force-dynamic";

const updateSchema = adminProductUpdateSchema.extend({
  images: z.array(z.string().max(120)).max(8).optional(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(request)) return jsonError(403, "Cross-origin request blocked");
  if (!(await isAdminRequest(request))) return jsonError(401, "Sign in to manage products.");
  const db = await tryGetReadyDb();
  if (!db) return jsonError(503, "Database unavailable");

  const { id } = await context.params;
  const existing = await getProductById(db, id);
  if (!existing) return jsonError(404, "Product not found");

  const parsed = updateSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError(400, formatZodError(parsed.error));

  const updated = await updateProduct(db, id, {
    ...parsed.data,
    brand: parsed.data.brand || null,
    size: parsed.data.size || null,
    confirmNote: parsed.data.confirmNote || null,
    images: parsed.data.images === undefined ? undefined : sanitiseImagePaths(parsed.data.images),
  });
  if (!updated) return jsonError(500, "Could not save the product. Please try again.");
  return jsonOk({ id, saved: true });
}
