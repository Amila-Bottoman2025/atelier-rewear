import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { D1Database } from "./d1";
import { SCHEMA_STATEMENTS } from "./schema";
import { seedProducts, shouldRefreshSeedImageList } from "./seed";
import {
  applyLegacyDeliveryMigration,
  DEFAULT_SETTINGS,
  isLegacyDeliverySettings,
  settingsSchema,
} from "./settings";

const readyByDb = new WeakMap<object, Promise<void>>();
const SETTINGS_DELIVERY_MIGRATION = "2026-12-24-delivery-rate";
const PRODUCT_IMAGES_MIGRATION = "2026-12-25-product-images";

export class DbUnavailableError extends Error {
  constructor() {
    super("The database binding is not available in this runtime");
    this.name = "DbUnavailableError";
  }
}

export async function getDb(): Promise<D1Database> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const db = (env as unknown as { DB?: D1Database }).DB;
    if (db) return db;
  } catch {
    // fall through to the error below
  }
  throw new DbUnavailableError();
}

/**
 * Returns a database whose schema exists and whose product and settings tables
 * have been seeded. Safe to call on every request: the check runs once per
 * database instance per isolate.
 */
export async function getReadyDb(): Promise<D1Database> {
  const db = await getDb();
  let ready = readyByDb.get(db as object);
  if (!ready) {
    ready = initialise(db).catch((error: unknown) => {
      readyByDb.delete(db as object);
      throw error;
    });
    readyByDb.set(db as object, ready);
  }
  await ready;
  return db;
}

export async function tryGetReadyDb(): Promise<D1Database | null> {
  try {
    return await getReadyDb();
  } catch (error) {
    if (error instanceof DbUnavailableError) return null;
    console.error("Database initialisation failed", error);
    return null;
  }
}

async function initialise(db: D1Database): Promise<void> {
  for (const sql of SCHEMA_STATEMENTS) {
    await db.prepare(sql).run();
  }

  const seed = seedProducts();
  const countRow = await db.prepare("SELECT COUNT(*) AS n FROM products").first<{ n: number }>();
  if (!countRow || Number(countRow.n) < seed.length) {
    const now = new Date().toISOString();
    const statements = seed.map((p) =>
      db
        .prepare(
          `INSERT OR IGNORE INTO products (
            id, slug, title, brand, department, category, price_cents, size, condition, condition_note,
            colour, trade, details, confirm, confirm_note, listed_at, images, status, stock,
            source_url, source_slug, source_id, seo_eligible, verified_at, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          p.id,
          p.slug,
          p.title,
          p.brand,
          p.department,
          p.category,
          p.priceCents,
          p.size,
          p.condition,
          p.conditionNote,
          JSON.stringify(p.colour),
          p.trade,
          JSON.stringify(p.details),
          JSON.stringify(p.confirm),
          p.confirmNote,
          p.listedAt,
          JSON.stringify(p.images),
          p.status,
          p.stock,
          p.sourceUrl,
          p.sourceSlug,
          p.sourceId,
          p.seoEligible ? 1 : 0,
          p.verifiedAt,
          now,
          now,
        ),
    );
    if (statements.length > 0) await db.batch(statements);
  }

  await migrateSeedProductImages(db, seed);

  const settingsRow = await db.prepare("SELECT value FROM settings WHERE key = ?").bind("store").first<{ value: string }>();
  if (!settingsRow) {
    await db
      .prepare("INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES (?, ?, ?)")
      .bind("store", JSON.stringify(DEFAULT_SETTINGS), new Date().toISOString())
      .run();
  }

  await migrateLegacyDeliverySettings(db);
}

async function migrateSeedProductImages(
  db: D1Database,
  seed: ReturnType<typeof seedProducts>,
): Promise<void> {
  const marker = await db
    .prepare("SELECT id FROM migrations WHERE id = ?")
    .bind(PRODUCT_IMAGES_MIGRATION)
    .first<{ id: string }>();
  if (marker) return;

  const products = await db
    .prepare(`SELECT id, images FROM products WHERE id IN (${seed.map(() => "?").join(", ")})`)
    .bind(...seed.map((product) => product.id))
    .all<{ id: string; images: string }>();
  const seededById = new Map(seed.map((product) => [product.id, product]));
  const now = new Date().toISOString();
  const statements = [
    db
      .prepare("INSERT OR IGNORE INTO migrations (id, applied_at) VALUES (?, ?)")
      .bind(PRODUCT_IMAGES_MIGRATION, now),
    ...(products.results ?? []).flatMap((row) => {
      const product = seededById.get(row.id);
      if (!product) return [];

      const currentImages = parseJsonArray(row.images);
      if (!shouldRefreshSeedImageList(currentImages, product.images)) return [];

      return [
        db
          .prepare("UPDATE products SET images = ?, updated_at = ? WHERE id = ? AND images = ?")
          .bind(JSON.stringify(product.images), now, row.id, row.images),
      ];
    }),
  ];
  await db.batch(statements);
}

async function migrateLegacyDeliverySettings(db: D1Database): Promise<void> {
  const marker = await db
    .prepare("SELECT id FROM migrations WHERE id = ?")
    .bind(SETTINGS_DELIVERY_MIGRATION)
    .first<{ id: string }>();
  if (marker) return;

  // Snapshot the exact row before claiming the migration. The conditional
  // update below can only succeed while this row is unchanged, so an admin
  // pause or rate change cannot be overwritten by the one-time upgrade.
  const snapshot = await db
    .prepare("SELECT value, updated_at FROM settings WHERE key = ?")
    .bind("store")
    .first<{ value: string; updated_at: string }>();
  if (!snapshot) return;

  let current;
  try {
    const parsed = settingsSchema.safeParse(JSON.parse(snapshot.value));
    current = parsed.success ? parsed.data : null;
  } catch {
    current = null;
  }

  const isLegacy = current !== null && isLegacyDeliverySettings(current);

  const claim = await db
    .prepare("INSERT OR IGNORE INTO migrations (id, applied_at) VALUES (?, ?)")
    .bind(SETTINGS_DELIVERY_MIGRATION, new Date().toISOString())
    .run();
  if (claim.meta?.changes !== 1 || !isLegacy || !current) return;

  await db
    .prepare(
      `UPDATE settings SET value = ?, updated_at = ?
       WHERE key = ? AND value = ? AND updated_at = ?`,
    )
    .bind(
      JSON.stringify(applyLegacyDeliveryMigration(current)),
      new Date().toISOString(),
      "store",
      snapshot.value,
      snapshot.updated_at,
    )
    .run();
}

export function parseJsonArray(value: unknown): string[] {
  if (typeof value !== "string" || value.length === 0) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}
