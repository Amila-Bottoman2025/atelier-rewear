import { tryGetReadyDb } from "@/lib/db";
import { getOrderByReference, markOrderFailed, markOrderPaid } from "@/lib/orders";
import { getPaystackSecret, isSuccessfulCharge, verifyPaystackSignature, verifyTransaction } from "@/lib/payments/paystack";
import { jsonError, jsonOk } from "@/lib/security";

export const dynamic = "force-dynamic";

/**
 * Paystack webhook. Verifies X-Paystack-Signature (HMAC-SHA512 of the raw body with the
 * secret key), then re-checks the transaction with Paystack's verify endpoint before
 * marking the order paid. Non-2xx responses make Paystack retry, so handled events
 * always return 200.
 */
export async function POST(request: Request) {
  const secret = await getPaystackSecret();
  if (!secret) return jsonError(503, "Payments are not configured");

  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature");
  const valid = await verifyPaystackSignature(rawBody, signature, secret);
  if (!valid) return jsonError(401, "Invalid signature");

  let event: { event?: string; data?: { reference?: string; status?: string } };
  try {
    event = JSON.parse(rawBody) as typeof event;
  } catch {
    return jsonError(400, "Invalid payload");
  }

  const reference = event.data?.reference;
  if (!reference) return jsonOk({ received: true });

  const db = await tryGetReadyDb();
  if (!db) return jsonError(503, "Database unavailable");

  const order = await getOrderByReference(db, reference);
  if (!order) return jsonOk({ received: true });

  if (event.event === "charge.success") {
    const verified = await verifyTransaction(secret, reference);
    if (verified.ok && typeof verified.amountCents === "number" && verified.currency === "ZAR" && isSuccessfulCharge(verified, order.totalCents)) {
      await markOrderPaid(db, reference, verified.reference ?? reference, verified.amountCents);
    } else {
      console.error("Paystack webhook charge.success failed verification", { reference });
    }
  } else if (event.event === "charge.failed" || event.data?.status === "failed") {
    await markOrderFailed(db, reference);
  }

  return jsonOk({ received: true });
}
