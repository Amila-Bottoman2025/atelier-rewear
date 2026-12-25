import type { Metadata } from "next";
import { CheckoutClient } from "@/components/checkout-client";
import { tryGetReadyDb } from "@/lib/db";
import { paymentsConfigured } from "@/lib/payments/paystack";
import { readSettings, shippingIsChargeable } from "@/lib/settings";
import { DEFAULT_SETTINGS } from "@/lib/store-defaults";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your ATELIER REWARE order. Payments in South African rand through Paystack.",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const db = await tryGetReadyDb();
  const settings = db ? await readSettings(db) : DEFAULT_SETTINGS;
  const paymentsReady = await paymentsConfigured();
  const shippingReady = shippingIsChargeable(settings);

  return (
    <>
      <div className="container">
        <header className="page-head">
          <p className="eyebrow">Secure checkout · ZAR</p>
          <h1 className="page-title">Checkout</h1>
          <p className="lead">
            Archive pieces are one of one and are held for 45 minutes while you pay. Delivery is by pickup point across South Africa.
          </p>
        </header>
      </div>
      <CheckoutClient settings={settings} paymentsReady={paymentsReady} shippingReady={shippingReady} />
    </>
  );
}
