import { z } from "zod";
import { parseJsonArray } from "./db";
import type { D1Database } from "./d1";
import { formatZAR } from "./money";
import { DEFAULT_SETTINGS } from "./store-defaults";
import type { StoreSettings } from "./types";

export { DEFAULT_SETTINGS };

export const settingsSchema = z.object({
  shippingConfirmed: z.boolean(),
  flatShippingCents: z.number().int().min(0).max(10_000_000).nullable(),
  freeShippingThresholdCents: z.number().int().min(0).max(10_000_000).nullable(),
  announcement: z.string().trim().max(140).nullable(),
});

export async function readSettings(db: D1Database): Promise<StoreSettings> {
  const row = await db.prepare("SELECT value FROM settings WHERE key = ?").bind("store").first<{ value: string }>();
  if (!row) return DEFAULT_SETTINGS;
  try {
    const parsed = settingsSchema.safeParse(JSON.parse(row.value));
    return parsed.success ? parsed.data : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function readDeliverySummary(db: D1Database | null): Promise<DeliverySummary> {
  const settings = db ? await readSettings(db) : DEFAULT_SETTINGS;
  return deliverySummary(settings);
}

export async function writeSettings(db: D1Database, settings: StoreSettings): Promise<void> {
  await db
    .prepare(
      `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
    .bind("store", JSON.stringify(settings), new Date().toISOString())
    .run();
}

/** True when the store has everything it needs to charge a card online. */
export function shippingIsChargeable(settings: StoreSettings): boolean {
  return settings.shippingConfirmed && settings.flatShippingCents !== null;
}

export interface DeliverySummary {
  rate: string | null;
  threshold: string | null;
  sentence: string | null;
}

export function isLegacyDeliverySettings(settings: StoreSettings): boolean {
  return (
    !settings.shippingConfirmed &&
    settings.flatShippingCents === null &&
    settings.freeShippingThresholdCents === null
  );
}

export function applyLegacyDeliveryMigration(settings: StoreSettings): StoreSettings {
  if (!isLegacyDeliverySettings(settings)) return settings;
  return { ...DEFAULT_SETTINGS, announcement: settings.announcement };
}

/**
 * Customer-facing delivery copy built from confirmed settings. All values are
 * null while delivery is unconfirmed, so pages show a placeholder instead.
 */
export function deliverySummary(settings: StoreSettings): DeliverySummary {
  const confirmed = shippingIsChargeable(settings);
  const rate = confirmed && settings.flatShippingCents !== null ? formatZAR(settings.flatShippingCents) : null;
  const threshold =
    confirmed && settings.freeShippingThresholdCents !== null ? formatZAR(settings.freeShippingThresholdCents) : null;
  const sentence = rate
    ? threshold
      ? `Delivery is ${rate}, and orders of ${threshold} or more get free delivery.`
      : `Delivery is ${rate}.`
    : null;
  return { rate, threshold, sentence };
}

export { parseJsonArray };
