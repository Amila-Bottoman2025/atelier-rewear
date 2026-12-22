import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeader } from "@/components/admin/admin-header";
import { NewProductForm } from "@/components/admin/new-product-form";
import { listAllProducts } from "@/lib/catalog";
import { categoryLabel } from "@/lib/config";
import { tryGetReadyDb } from "@/lib/db";
import { formatZAR } from "@/lib/money";
import { isAdminRequest } from "@/lib/security";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Products · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminProductsPage() {
  const cookieHeader = (await headers()).get("cookie") ?? "";
  const signedIn = await isAdminRequest(new Request("http://localhost/admin/products", { headers: { cookie: cookieHeader } }));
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
  const products = db ? await listAllProducts(db) : [];

  return (
    <div className="container admin-shell">
      <AdminHeader current="/admin/products" />
      <NewProductForm />
      <div className="table-wrap panel">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Piece</th>
              <th>Category</th>
              <th>Price</th>
              <th>Size</th>
              <th>Stock</th>
              <th>Status</th>
              <th>Confirm</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id}>
                <td className="mono">{product.id}</td>
                <td>
                  <strong style={{ fontWeight: 500 }}>{product.title}</strong>
                  <br />
                  <span className="muted">{product.brand ?? "Brand to confirm"}</span>
                </td>
                <td>
                  {categoryLabel(product.category)}
                  <br />
                  <span className="muted">{product.department}</span>
                </td>
                <td className="num">{formatZAR(product.priceCents)}</td>
                <td>{product.size ?? (product.category === "bags" ? "One size" : "—")}</td>
                <td className="num">{product.stock}</td>
                <td>
                  {product.status}
                  {product.seoEligible ? "" : " · noindex"}
                </td>
                <td>{product.confirm.length > 0 ? product.confirm.join(", ") : "—"}</td>
                <td>
                  <Link href={`/admin/products/${product.id}`} className="text-link" style={{ fontSize: 14 }}>
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
