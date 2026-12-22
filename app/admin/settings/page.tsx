import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { AdminHeader } from "@/components/admin/admin-header";
import { SettingsForm } from "@/components/admin/settings-form";
import { tryGetReadyDb } from "@/lib/db";
import { isAdminRequest } from "@/lib/security";
import { readSettings } from "@/lib/settings";
import { DEFAULT_SETTINGS } from "@/lib/store-defaults";
import { paymentsConfigured } from "@/lib/payments/paystack";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Settings · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminSettingsPage() {
  const cookieHeader = (await headers()).get("cookie") ?? "";
  const signedIn = await isAdminRequest(new Request("http://localhost/admin/settings", { headers: { cookie: cookieHeader } }));
  if (!signedIn) {
    return (
      <div className="container admin-shell">
        <div className="panel">
          <p>
            <Link href="/admin" className="text-link">
              Sign in through the admin page
            </Link>
          </p>
        </div>
      </div>
    );
  }

  const db = await tryGetReadyDb();
  const settings = db ? await readSettings(db) : DEFAULT_SETTINGS;
  const paystack = await paymentsConfigured();

  return (
    <div className="container admin-shell">
      <AdminHeader current="/admin/settings" />
      <div className="panel" style={{ maxWidth: 640 }}>
        <h2 className="form-section__title" style={{ borderBottom: 0, paddingBottom: 0 }}>
          Checkout readiness
        </h2>
        <ul className="detail-list">
          <li>Paystack secret key: {paystack ? "connected" : "not connected (set PAYSTACK_SECRET_KEY as a site secret)"}</li>
          <li>Delivery rate: {settings.shippingConfirmed && settings.flatShippingCents !== null ? "confirmed" : "not confirmed yet [CONFIRM FROM IG]"}</li>
          <li>Free-delivery threshold: {settings.freeShippingThresholdCents !== null ? "set" : "not set [CONFIRM FROM IG]"}</li>
        </ul>
        <p className="muted" style={{ fontSize: 14 }}>
          Online payment opens only when Paystack is connected and a delivery rate is confirmed below. Until then, checkout shows a clear notice and directs shoppers to Instagram or Yaga. Nothing is ever marked paid on the client.
        </p>
      </div>
      <SettingsForm settings={settings} />
    </div>
  );
}
