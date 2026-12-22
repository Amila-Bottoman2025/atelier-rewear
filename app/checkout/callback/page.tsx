import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { tryGetReadyDb } from "@/lib/db";
import { getOrderByReference, markOrderPaid } from "@/lib/orders";
import { getPaystackSecret, isSuccessfulCharge, verifyTransaction } from "@/lib/payments/paystack";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Confirming payment",
  robots: { index: false, follow: false },
};

const REFERENCE_PATTERN = /^AW-[A-Z0-9]{6}$/;

/**
 * Paystack sends the shopper back here with ?reference=...
 * The payment is confirmed only by asking Paystack's verify endpoint on the server.
 */
export default async function CheckoutCallbackPage({ searchParams }: { searchParams: Promise<{ reference?: string; trxref?: string }> }) {
  const params = await searchParams;
  const raw = (params.reference ?? params.trxref ?? "").trim().toUpperCase();
  if (!REFERENCE_PATTERN.test(raw)) {
    return (
      <div className="container">
        <div className="order-panel">
          <h1 className="page-title" style={{ fontSize: "clamp(2rem, 4vw, 3rem)" }}>
            We could not read that payment reference
          </h1>
          <p className="lead">If money left your account, send us the Paystack reference and we will check it by hand.</p>
          <div className="row-wrap">
            <Link href="/collections" className="btn btn-primary">
              Back to the archive
            </Link>
            <Link href="/info/contact" className="btn btn-secondary">
              Contact us
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const db = await tryGetReadyDb();
  if (!db) redirect(`/order/${raw}`);

  const order = await getOrderByReference(db, raw);
  if (!order) redirect(`/order/${raw}`);

  if (order.status === "pending") {
    const secret = await getPaystackSecret();
    if (secret) {
      const verified = await verifyTransaction(secret, raw);
      if (verified.ok && typeof verified.amountCents === "number" && isSuccessfulCharge(verified, order.totalCents)) {
        await markOrderPaid(db, raw, verified.reference ?? raw, verified.amountCents);
      }
    }
  }

  redirect(`/order/${raw}`);
}
