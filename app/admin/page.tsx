import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { AdminHeader } from "@/components/admin/admin-header";
import { AdminLoginForm } from "@/components/admin/login-form";
import { listAllProducts } from "@/lib/catalog";
import { tryGetReadyDb } from "@/lib/db";
import { listOrders } from "@/lib/orders";
import { adminIsConfigured, isAdminRequest } from "@/lib/security";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default async function AdminHome() {
  const configured = await adminIsConfigured();
  const cookieHeader = (await headers()).get("cookie") ?? "";
  const signedIn = await isAdminRequest(new Request("http://localhost/admin", { headers: { cookie: cookieHeader } }));

  if (!configured) {
    return (
      <div className="container admin-shell">
        <div className="panel" style={{ maxWidth: 640 }}>
          <h1 className="page-title" style={{ fontSize: "clamp(2rem, 4vw, 3rem)" }}>
            Admin is locked
          </h1>
          <p>
            Product, order and delivery settings are managed here. To unlock this area, add an <code>ADMIN_PASSWORD</code> secret to the
            site (Sites → Secrets). No password is stored in the code.
          </p>
          <p className="muted">
            Payment keys (<code>PAYSTACK_SECRET_KEY</code>) and the optional <code>ADMIN_SESSION_SECRET</code> are set the same way.
          </p>
          <Link href="/" className="text-link" style={{ justifySelf: "start" }}>
            Back to the storefront
          </Link>
        </div>
      </div>
    );
  }

  if (!signedIn) {
    return (
      <div className="container admin-shell">
        <AdminLoginForm />
      </div>
    );
  }

  const db = await tryGetReadyDb();
  const products = db ? await listAllProducts(db) : [];
  const orders = db ? await listOrders(db) : [];
  const active = products.filter((p) => p.status === "active").length;
  const paid = orders.filter((o) => o.status === "paid" || o.status === "fulfilled");
  const revenue = paid.reduce((sum, o) => sum + o.totalCents, 0);
  const pending = orders.filter((o) => o.status === "pending").length;

  return (
    <div className="container admin-shell">
      <AdminHeader current="/admin" />
      <div className="admin-cards">
        <Link href="/admin/products" className="admin-card">
          <span className="admin-card__value tabular">{active}</span>
          <span className="muted">Active pieces ({products.length} total)</span>
        </Link>
        <Link href="/admin/orders" className="admin-card">
          <span className="admin-card__value tabular">{orders.length}</span>
          <span className="muted">Orders ({pending} awaiting payment)</span>
        </Link>
        <Link href="/admin/orders" className="admin-card">
          <span className="admin-card__value tabular">R {(revenue / 100).toLocaleString("en-ZA")}</span>
          <span className="muted">Paid order value, before refunds</span>
        </Link>
      </div>
      <div className="panel">
        <h2 className="form-section__title" style={{ borderBottom: 0, paddingBottom: 0 }}>
          Updating a drop
        </h2>
        <p>
          Products, stock and delivery rates live in the site database (Cloudflare D1), not in the code. Edit a piece under{" "}
          <Link href="/admin/products" className="link-underline">
            Products
          </Link>
          , confirm delivery rates under{" "}
          <Link href="/admin/settings" className="link-underline">
            Settings
          </Link>
          , and track payments under{" "}
          <Link href="/admin/orders" className="link-underline">
            Orders
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
