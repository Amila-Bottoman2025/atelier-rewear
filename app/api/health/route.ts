import { tryGetReadyDb } from "@/lib/db";
import { paymentsConfigured } from "@/lib/payments/paystack";
import { readSettings, shippingIsChargeable } from "@/lib/settings";
import { DEFAULT_SETTINGS } from "@/lib/store-defaults";

export const dynamic = "force-dynamic";

/** Lightweight readiness probe. Exposes no secrets or personal data. */
export async function GET() {
  const db = await tryGetReadyDb();
  const settings = db ? await readSettings(db) : DEFAULT_SETTINGS;
  const payments = await paymentsConfigured();
  const shipping = shippingIsChargeable(settings);
  return Response.json(
    {
      ok: true,
      database: db !== null,
      payments,
      shipping,
      checkoutOpen: payments && shipping,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
