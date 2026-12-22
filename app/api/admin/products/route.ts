import { tryGetReadyDb } from "@/lib/db";
import { readJson } from "@/lib/http";
import { createProduct, sanitiseImagePaths } from "@/lib/product-admin";
import { isAdminRequest, isSameOrigin, jsonError, jsonOk } from "@/lib/security";
import { adminProductUpdateSchema, formatZodError } from "@/lib/validation";
import { z } from "zod";

export const dynamic = "force-dynamic";

const createSchema = adminProductUpdateSchema.extend({
  images: z.array(z.string().max(120)).max(8).optional(),
});

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError(403, "Cross-origin request blocked");
  if (!(await isAdminRequest(request))) return jsonError(401, "Sign in to manage products.");
  const db = await tryGetReadyDb();
  if (!db) return jsonError(503, "Database unavailable");

  const parsed = createSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError(400, formatZodError(parsed.error));

  const result = await createProduct(db, {
    ...parsed.data,
    brand: parsed.data.brand || null,
    size: parsed.data.size || null,
    confirmNote: parsed.data.confirmNote || null,
    images: sanitiseImagePaths(parsed.data.images),
  });
  if (!result.ok) return jsonError(500, result.error);
  return jsonOk({ id: result.id, slug: result.slug }, 201);
}
