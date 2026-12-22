import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { AdminHeader } from "@/components/admin/admin-header";
import { ProductForm } from "@/components/admin/product-form";
import { getProductById } from "@/lib/catalog";
import { tryGetReadyDb } from "@/lib/db";
import { isAdminRequest } from "@/lib/security";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Edit product · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminProductPage({ params }: { params: Promise<{ id: string }> }) {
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

  const { id } = await params;
  const db = await tryGetReadyDb();
  const product = db ? await getProductById(db, id.toUpperCase()) : null;
  if (!product) notFound();

  return (
    <div className="container admin-shell">
      <AdminHeader current="/admin/products" />
      <ProductForm product={product} />
    </div>
  );
}
