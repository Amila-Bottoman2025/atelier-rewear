import type { SortId } from "./config";
import type { D1Database } from "./d1";
import { parseJsonArray, tryGetReadyDb } from "./db";
import { expireStaleOrders } from "./orders";
import { seedProducts } from "./seed";
import type { Department, Product, ProductStatus } from "./types";

export const PRODUCT_COLUMNS = `id, slug, title, brand, department, category, price_cents, size, condition, condition_note,
  colour, trade, details, confirm, confirm_note, listed_at, images, status, stock,
  source_url, source_slug, source_id, seo_eligible, verified_at, created_at, updated_at`;

export function mapProductRow(row: Record<string, unknown>): Product {
  const seo = Number(row.seo_eligible ?? 1);
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    brand: row.brand === null || row.brand === undefined ? null : String(row.brand),
    department: row.department === "women" ? "women" : "men",
    category: String(row.category),
    priceCents: Number(row.price_cents),
    size: row.size === null || row.size === undefined || row.size === "" ? null : String(row.size),
    condition: String(row.condition),
    conditionNote: row.condition_note ? String(row.condition_note) : null,
    colour: parseJsonArray(row.colour),
    trade: row.trade ? String(row.trade) : null,
    details: parseJsonArray(row.details),
    confirm: parseJsonArray(row.confirm),
    confirmNote: row.confirm_note ? String(row.confirm_note) : null,
    listedAt: String(row.listed_at),
    images: parseJsonArray(row.images),
    status: (["active", "draft", "archived"].includes(String(row.status)) ? String(row.status) : "active") as ProductStatus,
    stock: Number(row.stock ?? 0),
    sourceUrl: row.source_url ? String(row.source_url) : null,
    sourceSlug: row.source_slug ? String(row.source_slug) : null,
    sourceId: row.source_id ? String(row.source_id) : null,
    seoEligible: seo === 1 && parseJsonArray(row.confirm).length === 0,
    verifiedAt: row.verified_at ? String(row.verified_at) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

/** Storefront catalog. Falls back to the verified seed if D1 is not bound (local preview). */
export async function listActiveProducts(): Promise<{ products: Product[]; degraded: boolean }> {
  const db = await tryGetReadyDb();
  if (!db) {
    return { products: seedProducts().filter((p) => p.status === "active"), degraded: true };
  }
  try {
    await expireStaleOrders(db);
  } catch (error) {
    console.error("Could not release stale reservations", error);
  }
  const { results } = await db
    .prepare(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE status = 'active' ORDER BY listed_at DESC`)
    .all<Record<string, unknown>>();
  return { products: (results ?? []).map(mapProductRow), degraded: false };
}

export async function listAllProducts(db: D1Database): Promise<Product[]> {
  const { results } = await db
    .prepare(`SELECT ${PRODUCT_COLUMNS} FROM products ORDER BY listed_at DESC`)
    .all<Record<string, unknown>>();
  return (results ?? []).map(mapProductRow);
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const db = await tryGetReadyDb();
  if (!db) return seedProducts().find((p) => p.slug === slug && p.status === "active") ?? null;
  const row = await db
    .prepare(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE slug = ? AND status = 'active'`)
    .bind(slug)
    .first<Record<string, unknown>>();
  return row ? mapProductRow(row) : null;
}

export async function getProductById(db: D1Database, id: string): Promise<Product | null> {
  const row = await db.prepare(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ?`).bind(id).first<Record<string, unknown>>();
  return row ? mapProductRow(row) : null;
}

export interface CatalogQuery {
  department?: string;
  category?: string;
  size?: string;
  sort?: SortId;
}

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];

function sizeRank(size: string): number {
  const upper = size.toUpperCase();
  const index = SIZE_ORDER.indexOf(upper);
  if (index >= 0) return index;
  const num = Number(size);
  return Number.isFinite(num) ? 100 + num : 1000;
}

export function queryProducts(products: Product[], query: CatalogQuery): Product[] {
  const filtered = products.filter((p) => {
    if (query.department && p.department !== query.department) return false;
    if (query.category && p.category !== query.category) return false;
    if (query.size && (p.size ?? "") !== query.size) return false;
    return true;
  });
  const sorted = [...filtered];
  switch (query.sort) {
    case "price-asc":
      sorted.sort((a, b) => a.priceCents - b.priceCents || a.title.localeCompare(b.title));
      break;
    case "price-desc":
      sorted.sort((a, b) => b.priceCents - a.priceCents || a.title.localeCompare(b.title));
      break;
    case "brand":
      sorted.sort((a, b) => (a.brand ?? "zzz").localeCompare(b.brand ?? "zzz") || a.title.localeCompare(b.title));
      break;
    default:
      sorted.sort((a, b) => b.listedAt.localeCompare(a.listedAt) || a.id.localeCompare(b.id));
  }
  return sorted;
}

export interface Facets {
  departments: { id: string; label: string; count: number }[];
  categories: { id: string; label: string; count: number }[];
  sizes: string[];
}

export function buildFacets(products: Product[]): Facets {
  const deptCounts = new Map<string, number>();
  const catCounts = new Map<string, number>();
  const sizes = new Set<string>();
  for (const p of products) {
    deptCounts.set(p.department, (deptCounts.get(p.department) ?? 0) + 1);
    catCounts.set(p.category, (catCounts.get(p.category) ?? 0) + 1);
    if (p.size) sizes.add(p.size);
  }
  return {
    departments: [
      { id: "women", label: "Women", count: deptCounts.get("women") ?? 0 },
      { id: "men", label: "Men", count: deptCounts.get("men") ?? 0 },
    ],
    categories: [...catCounts.entries()]
      .map(([id, count]) => ({ id, label: id, count }))
      .sort((a, b) => a.id.localeCompare(b.id)),
    sizes: [...sizes].sort((a, b) => sizeRank(a) - sizeRank(b)),
  };
}

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

export function normaliseDepartment(value: string): Department {
  return value === "women" ? "women" : "men";
}

export async function countProducts(db: D1Database): Promise<number> {
  const row = await db.prepare("SELECT COUNT(*) AS n FROM products").first<{ n: number }>();
  return Number(row?.n ?? 0);
}
