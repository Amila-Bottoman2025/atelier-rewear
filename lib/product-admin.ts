import type { D1Database } from "./d1";
import type { Department, ProductStatus } from "./types";

export interface ProductAdminInput {
  title: string;
  brand: string | null;
  department: Department;
  category: string;
  priceCents: number;
  size: string | null;
  condition: string;
  stock: number;
  status: ProductStatus;
  details: string[];
  confirm: string[];
  confirmNote: string | null;
  images?: string[];
}

const IMAGE_BASE_PATTERN = /^\/media\/products\/[a-z0-9-]+\/[0-9a-z-]+$/;

export function sanitiseImagePaths(paths: string[] | undefined): string[] {
  if (!paths) return [];
  return paths.map((p) => p.trim()).filter((p) => IMAGE_BASE_PATTERN.test(p)).slice(0, 8);
}

export async function updateProduct(db: D1Database, id: string, input: ProductAdminInput): Promise<boolean> {
  const now = new Date().toISOString();
  const images = sanitiseImagePaths(input.images);
  const hasImages = input.images !== undefined;
  const seoEligible = input.confirm.length === 0 ? 1 : 0;
  const result = hasImages
    ? await db
        .prepare(
          `UPDATE products SET title = ?, brand = ?, department = ?, category = ?, price_cents = ?, size = ?, condition = ?,
             stock = ?, status = ?, details = ?, confirm = ?, confirm_note = ?, images = ?, seo_eligible = ?, updated_at = ?
           WHERE id = ?`,
        )
        .bind(
          input.title,
          input.brand,
          input.department,
          input.category,
          input.priceCents,
          input.size,
          input.condition,
          input.stock,
          input.status,
          JSON.stringify(input.details),
          JSON.stringify(input.confirm),
          input.confirmNote,
          JSON.stringify(images),
          seoEligible,
          now,
          id,
        )
        .run()
    : await db
        .prepare(
          `UPDATE products SET title = ?, brand = ?, department = ?, category = ?, price_cents = ?, size = ?, condition = ?,
             stock = ?, status = ?, details = ?, confirm = ?, confirm_note = ?, seo_eligible = ?, updated_at = ?
           WHERE id = ?`,
        )
        .bind(
          input.title,
          input.brand,
          input.department,
          input.category,
          input.priceCents,
          input.size,
          input.condition,
          input.stock,
          input.status,
          JSON.stringify(input.details),
          JSON.stringify(input.confirm),
          input.confirmNote,
          seoEligible,
          now,
          id,
        )
        .run();
  return (result.meta?.changes ?? 0) === 1;
}

async function uniqueSlug(db: D1Database, title: string): Promise<string> {
  const base = slugify(title) || "piece";
  for (let attempt = 0; attempt < 20; attempt++) {
    const candidate = attempt === 0 ? base : `${base}-${attempt + 1}`;
    const existing = await db.prepare("SELECT id FROM products WHERE slug = ?").bind(candidate).first<{ id: string }>();
    if (!existing) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}

function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export async function createProduct(db: D1Database, input: ProductAdminInput): Promise<{ ok: true; id: string; slug: string } | { ok: false; error: string }> {
  const last = await db.prepare("SELECT id FROM products ORDER BY id DESC LIMIT 1").first<{ id: string }>();
  const lastNumber = last ? Number(last.id.replace(/[^0-9]/g, "")) : 0;
  const id = `AW-${String((Number.isFinite(lastNumber) ? lastNumber : 0) + 1).padStart(3, "0")}`;
  const slug = await uniqueSlug(db, input.title);
  const now = new Date().toISOString();
  const images = sanitiseImagePaths(input.images);
  const seoEligible = input.confirm.length === 0 ? 1 : 0;

  try {
    await db
      .prepare(
        `INSERT INTO products (
          id, slug, title, brand, department, category, price_cents, size, condition, condition_note,
          colour, trade, details, confirm, confirm_note, listed_at, images, status, stock,
          source_url, source_slug, source_id, seo_eligible, verified_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, '[]', NULL, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL, ?, NULL, ?, ?)`,
      )
      .bind(
        id,
        slug,
        input.title,
        input.brand,
        input.department,
        input.category,
        input.priceCents,
        input.size,
        input.condition,
        JSON.stringify(input.details),
        JSON.stringify(input.confirm),
        input.confirmNote,
        now,
        JSON.stringify(images),
        input.status,
        input.stock,
        seoEligible,
        now,
        now,
      )
      .run();
  } catch (error) {
    console.error("Could not create product", error);
    return { ok: false, error: "Could not save the new product. Please try again." };
  }
  return { ok: true, id, slug };
}
