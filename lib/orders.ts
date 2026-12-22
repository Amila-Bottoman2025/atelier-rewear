import type { CartLine } from "./cart";
import type { D1Database } from "./d1";
import type { Order, OrderItem, OrderStatus } from "./types";

const REFERENCE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const RESERVATION_MINUTES = 45;

export function generateReference(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  let out = "";
  for (const byte of bytes) out += REFERENCE_ALPHABET[byte % REFERENCE_ALPHABET.length];
  return `AW-${out}`;
}

export interface CreateOrderInput {
  reference: string;
  email: string;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  suburb: string;
  city: string;
  province: string;
  postalCode: string;
  deliveryMethod: string;
  note: string;
}

export type ReservationResult =
  | { ok: true; subtotalCents: number; lines: CartLine[] }
  | { ok: false; reason: "out_of_stock" | "unavailable"; productId: string };

/**
 * Decrements stock for every cart line and returns the priced lines.
 * One-of-one archive pieces can only be reserved once. If any line fails,
 * the lines already reserved are released again.
 */
export async function reserveStock(db: D1Database, requested: { productId: string; quantity: number }[]): Promise<ReservationResult> {
  const now = new Date().toISOString();
  const reserved: { productId: string; quantity: number }[] = [];
  const lines: CartLine[] = [];

  for (const item of requested) {
    const row = await db
      .prepare("SELECT id, slug, title, brand, price_cents, size, images, stock, status FROM products WHERE id = ?")
      .bind(item.productId)
      .first<Record<string, unknown>>();
    if (!row || String(row.status) !== "active" || Number(row.stock) < item.quantity) {
      await releaseStock(db, reserved);
      return { ok: false, reason: row && String(row.status) === "active" ? "out_of_stock" : "unavailable", productId: item.productId };
    }
    const update = await db
      .prepare("UPDATE products SET stock = stock - ?, updated_at = ? WHERE id = ? AND status = 'active' AND stock >= ?")
      .bind(item.quantity, now, item.productId, item.quantity)
      .run();
    if ((update.meta?.changes ?? 0) !== 1) {
      await releaseStock(db, reserved);
      return { ok: false, reason: "out_of_stock", productId: item.productId };
    }
    reserved.push(item);
    let image: string | null = null;
    try {
      const images = JSON.parse(String(row.images ?? "[]")) as string[];
      image = Array.isArray(images) && images[0] ? images[0] : null;
    } catch {
      image = null;
    }
    lines.push({
      productId: String(row.id),
      slug: String(row.slug),
      title: String(row.title),
      brand: row.brand ? String(row.brand) : null,
      priceCents: Number(row.price_cents),
      image,
      size: row.size ? String(row.size) : null,
      quantity: item.quantity,
      maxQuantity: 1,
    });
  }

  return { ok: true, subtotalCents: lines.reduce((sum, l) => sum + l.priceCents * l.quantity, 0), lines };
}

export async function releaseStock(db: D1Database, items: { productId: string; quantity: number }[]): Promise<void> {
  const now = new Date().toISOString();
  for (const item of items) {
    await db
      .prepare("UPDATE products SET stock = MIN(1, stock + ?), updated_at = ? WHERE id = ?")
      .bind(item.quantity, now, item.productId)
      .run();
  }
}

/** Expires pending orders older than the reservation window and frees their stock. */
export async function expireStaleOrders(db: D1Database): Promise<number> {
  const cutoff = new Date(Date.now() - RESERVATION_MINUTES * 60_000).toISOString();
  const { results } = await db
    .prepare("SELECT id FROM orders WHERE status = 'pending' AND created_at < ? LIMIT 25")
    .bind(cutoff)
    .all<{ id: string }>();
  const stale = results ?? [];
  if (stale.length === 0) return 0;

  const now = new Date().toISOString();
  for (const order of stale) {
    const items = await db
      .prepare("SELECT product_id, quantity FROM order_items WHERE order_id = ?")
      .bind(order.id)
      .all<{ product_id: string; quantity: number }>();
    const update = await db
      .prepare("UPDATE orders SET status = 'expired', updated_at = ? WHERE id = ? AND status = 'pending'")
      .bind(now, order.id)
      .run();
    if ((update.meta?.changes ?? 0) === 1) {
      await releaseStock(
        db,
        (items.results ?? []).map((item) => ({ productId: item.product_id, quantity: Number(item.quantity) })),
      );
    }
  }
  return stale.length;
}

export async function createPendingOrder(
  db: D1Database,
  input: CreateOrderInput,
  lines: CartLine[],
  shippingCents: number,
): Promise<{ order: Order; items: OrderItem[] }> {
  const now = new Date().toISOString();
  const subtotalCents = lines.reduce((sum, l) => sum + l.priceCents * l.quantity, 0);
  const totalCents = subtotalCents + shippingCents;
  const id = crypto.randomUUID();

  await db
    .prepare(
      `INSERT INTO orders (
        id, reference, status, payment_provider, provider_reference, email, full_name, phone,
        address_line1, address_line2, suburb, city, province, postal_code, delivery_method, note,
        subtotal_cents, shipping_cents, total_cents, currency, created_at, updated_at, paid_at
      ) VALUES (?, ?, 'pending', 'paystack', NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ZAR', ?, ?, NULL)`,
    )
    .bind(
      id,
      input.reference,
      input.email,
      input.fullName,
      input.phone,
      input.addressLine1,
      input.addressLine2 || null,
      input.suburb || null,
      input.city,
      input.province,
      input.postalCode,
      input.deliveryMethod,
      input.note || null,
      subtotalCents,
      shippingCents,
      totalCents,
      now,
      now,
    )
    .run();

  const itemStatements = lines.map((line) =>
    db
      .prepare(
        `INSERT INTO order_items (order_id, product_id, title, slug, price_cents, quantity, size, image)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(id, line.productId, line.title, line.slug, line.priceCents, line.quantity, line.size, line.image),
  );
  if (itemStatements.length > 0) await db.batch(itemStatements);

  const order = await getOrderByReference(db, input.reference);
  if (!order) throw new Error("Order was not saved");
  return { order, items: order.items };
}

export async function getOrderByReference(db: D1Database, reference: string): Promise<Order | null> {
  const row = await db.prepare("SELECT * FROM orders WHERE reference = ?").bind(reference).first<Record<string, unknown>>();
  if (!row) return null;
  const { results } = await db
    .prepare("SELECT product_id, title, slug, price_cents, quantity, size, image FROM order_items WHERE order_id = ? ORDER BY id")
    .bind(String(row.id))
    .all<Record<string, unknown>>();
  const items: OrderItem[] = (results ?? []).map((item) => ({
    productId: String(item.product_id),
    title: String(item.title),
    slug: String(item.slug),
    priceCents: Number(item.price_cents),
    quantity: Number(item.quantity),
    size: item.size ? String(item.size) : null,
    image: item.image ? String(item.image) : null,
  }));
  return mapOrderRow(row, items);
}

export function mapOrderRow(row: Record<string, unknown>, items: OrderItem[] = []): Order {
  return {
    id: String(row.id),
    reference: String(row.reference),
    status: String(row.status) as OrderStatus,
    paymentProvider: row.payment_provider ? String(row.payment_provider) : null,
    providerReference: row.provider_reference ? String(row.provider_reference) : null,
    email: String(row.email),
    fullName: String(row.full_name),
    phone: String(row.phone),
    addressLine1: String(row.address_line1),
    addressLine2: row.address_line2 ? String(row.address_line2) : null,
    suburb: row.suburb ? String(row.suburb) : null,
    city: String(row.city),
    province: String(row.province),
    postalCode: String(row.postal_code),
    deliveryMethod: String(row.delivery_method),
    note: row.note ? String(row.note) : null,
    subtotalCents: Number(row.subtotal_cents),
    shippingCents: Number(row.shipping_cents),
    totalCents: Number(row.total_cents),
    currency: String(row.currency ?? "ZAR"),
    items,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    paidAt: row.paid_at ? String(row.paid_at) : null,
  };
}

/**
 * Marks an order paid after the provider has been verified server-side.
 * Returns false when the order is unknown, the amount does not match, or the
 * order had already been cancelled.
 */
export async function markOrderPaid(
  db: D1Database,
  reference: string,
  providerReference: string,
  verifiedAmountCents: number,
): Promise<{ ok: boolean; reason?: "not_found" | "amount_mismatch" | "cancelled" | "already_paid" }> {
  const row = await db.prepare("SELECT id, status, total_cents FROM orders WHERE reference = ?").bind(reference).first<Record<string, unknown>>();
  if (!row) return { ok: false, reason: "not_found" };
  const status = String(row.status);
  if (status === "paid" || status === "fulfilled") return { ok: true, reason: "already_paid" };
  if (status === "cancelled") return { ok: false, reason: "cancelled" };
  if (Number(row.total_cents) !== verifiedAmountCents) return { ok: false, reason: "amount_mismatch" };

  const now = new Date().toISOString();
  await db
    .prepare("UPDATE orders SET status = 'paid', provider_reference = ?, paid_at = ?, updated_at = ? WHERE id = ? AND status IN ('pending', 'expired', 'payment_failed')")
    .bind(providerReference, now, now, String(row.id))
    .run();
  return { ok: true };
}

export async function markOrderFailed(db: D1Database, reference: string): Promise<void> {
  const row = await db.prepare("SELECT id, status FROM orders WHERE reference = ?").bind(reference).first<Record<string, unknown>>();
  if (!row || String(row.status) !== "pending") return;
  const now = new Date().toISOString();
  const update = await db
    .prepare("UPDATE orders SET status = 'payment_failed', updated_at = ? WHERE id = ? AND status = 'pending'")
    .bind(now, String(row.id))
    .run();
  if ((update.meta?.changes ?? 0) === 1) {
    const items = await db
      .prepare("SELECT product_id, quantity FROM order_items WHERE order_id = ?")
      .bind(String(row.id))
      .all<{ product_id: string; quantity: number }>();
    await releaseStock(
      db,
      (items.results ?? []).map((item) => ({ productId: item.product_id, quantity: Number(item.quantity) })),
    );
  }
}

export async function cancelOrder(db: D1Database, id: string): Promise<void> {
  const row = await db.prepare("SELECT id, status FROM orders WHERE id = ?").bind(id).first<Record<string, unknown>>();
  if (!row) return;
  const status = String(row.status);
  if (status === "cancelled" || status === "fulfilled") return;
  const now = new Date().toISOString();
  const update = await db
    .prepare("UPDATE orders SET status = 'cancelled', updated_at = ? WHERE id = ? AND status IN ('pending', 'payment_failed', 'expired')")
    .bind(now, id)
    .run();
  if ((update.meta?.changes ?? 0) === 1 && status === "pending") {
    const items = await db.prepare("SELECT product_id, quantity FROM order_items WHERE order_id = ?").bind(id).all<{ product_id: string; quantity: number }>();
    await releaseStock(
      db,
      (items.results ?? []).map((item) => ({ productId: item.product_id, quantity: Number(item.quantity) })),
    );
  }
}

export async function listOrders(db: D1Database, limit = 100): Promise<Order[]> {
  const { results } = await db.prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT ?").bind(limit).all<Record<string, unknown>>();
  const orders: Order[] = [];
  for (const row of results ?? []) {
    const items = await db
      .prepare("SELECT product_id, title, slug, price_cents, quantity, size, image FROM order_items WHERE order_id = ?")
      .bind(String(row.id))
      .all<Record<string, unknown>>();
    orders.push(
      mapOrderRow(
        row,
        (items.results ?? []).map((item) => ({
          productId: String(item.product_id),
          title: String(item.title),
          slug: String(item.slug),
          priceCents: Number(item.price_cents),
          quantity: Number(item.quantity),
          size: item.size ? String(item.size) : null,
          image: item.image ? String(item.image) : null,
        })),
      ),
    );
  }
  return orders;
}

export { RESERVATION_MINUTES };
