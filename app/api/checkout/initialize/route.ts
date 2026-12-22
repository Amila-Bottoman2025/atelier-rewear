import { computeTotals } from "@/lib/cart";
import { tryGetReadyDb } from "@/lib/db";
import { getSiteUrl } from "@/lib/env";
import { enforceRateLimit, jsonRateLimited, readJson } from "@/lib/http";
import { createPendingOrder, expireStaleOrders, generateReference, markOrderFailed, releaseStock, reserveStock } from "@/lib/orders";
import { getPaystackSecret, initializeTransaction } from "@/lib/payments/paystack";
import { isSameOrigin, jsonError, jsonOk } from "@/lib/security";
import { readSettings, shippingIsChargeable } from "@/lib/settings";
import { checkoutSchema, formatZodError } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * Starts a hosted Paystack checkout:
 * 1. validates the order and the store's readiness,
 * 2. reserves the one-of-one stock,
 * 3. creates a pending order,
 * 4. returns Paystack's authorization URL.
 * The browser never marks an order paid; only the callback and webhook do, after server-side verification.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError(403, "Cross-origin request blocked");

  const db = await tryGetReadyDb();
  if (!db) return jsonError(503, "Checkout is not available right now. Please try again shortly.");

  const limit = await enforceRateLimit(db, "checkout", request, 10, 600);
  if (!limit.allowed) return jsonRateLimited(limit);

  const parsed = checkoutSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError(400, formatZodError(parsed.error));

  const secret = await getPaystackSecret();
  if (!secret) {
    return jsonError(503, "Online payment is not connected yet. Send a DM to @atelierreware to order this piece.");
  }

  const settings = await readSettings(db);
  if (!shippingIsChargeable(settings)) {
    return jsonError(503, "Delivery rates are not confirmed yet, so online payment is paused. Send a DM to @atelierreware to order this piece.");
  }

  // One of one: each product may appear only once per order.
  const deduped = new Map<string, { productId: string; quantity: number }>();
  for (const item of parsed.data.items) deduped.set(item.productId, { productId: item.productId, quantity: 1 });
  const items = [...deduped.values()];

  try {
    await expireStaleOrders(db);
  } catch (error) {
    console.error("Could not release stale reservations", error);
  }

  const reservation = await reserveStock(db, items);
  if (!reservation.ok) {
    return jsonError(
      409,
      reservation.reason === "out_of_stock"
        ? "One of the pieces in your cart was just sold. Your cart has been updated."
        : "A piece in your cart is no longer available. Your cart has been updated.",
    );
  }

  const totals = computeTotals(reservation.lines, settings);
  if (totals.totalCents === null) {
    await releaseStock(db, items);
    return jsonError(503, "Delivery rates are not confirmed yet. Nothing was charged.");
  }

  const reference = generateReference();
  const siteUrl = await getSiteUrl();
  let orderReference = reference;

  try {
    const { order } = await createPendingOrder(
      db,
      {
        reference,
        email: parsed.data.email,
        fullName: parsed.data.fullName,
        phone: parsed.data.phone,
        addressLine1: parsed.data.addressLine1,
        addressLine2: parsed.data.addressLine2,
        suburb: parsed.data.suburb,
        city: parsed.data.city,
        province: parsed.data.province,
        postalCode: parsed.data.postalCode,
        deliveryMethod: parsed.data.deliveryMethod,
        note: parsed.data.note,
      },
      reservation.lines,
      totals.shippingCents ?? 0,
    );
    orderReference = order.reference;
  } catch (error) {
    console.error("Could not save the order", error);
    await releaseStock(db, items);
    return jsonError(500, "Could not save your order. Nothing was charged. Please try again.");
  }

  const result = await initializeTransaction(secret, {
    email: parsed.data.email,
    amountCents: totals.totalCents,
    reference: orderReference,
    callbackUrl: `${siteUrl}/checkout/callback`,
    metadata: { orderId: orderReference },
  });

  if (!result.ok) {
    await markOrderFailed(db, orderReference);
    console.error("Paystack initialize error", result.error);
    return jsonError(502, "The payment page could not be opened. Nothing was charged. Please try again in a moment.");
  }

  return jsonOk({ authorizationUrl: result.authorizationUrl, reference: orderReference });
}
