import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { AdminHeader } from "@/components/admin/admin-header";
import { OrderActions } from "@/components/admin/order-actions";
import { deliveryLabel } from "@/lib/config";
import { tryGetReadyDb } from "@/lib/db";
import { formatZAR } from "@/lib/money";
import { listOrders } from "@/lib/orders";
import { isAdminRequest } from "@/lib/security";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Orders · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminOrdersPage() {
  const cookieHeader = (await headers()).get("cookie") ?? "";
  const signedIn = await isAdminRequest(new Request("http://localhost/admin/orders", { headers: { cookie: cookieHeader } }));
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
  const orders = db ? await listOrders(db) : [];

  return (
    <div className="container admin-shell">
      <AdminHeader current="/admin/orders" />
      {orders.length === 0 ? (
        <div className="panel">
          <p>No orders yet. Paid orders from Paystack appear here after the payment is verified on the server.</p>
        </div>
      ) : (
        <div className="table-wrap panel">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Placed</th>
                <th>Customer</th>
                <th>Pieces</th>
                <th>Delivery</th>
                <th>Total</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td className="mono">{order.reference}</td>
                  <td className="num">{order.createdAt.slice(0, 16).replace("T", " ")}</td>
                  <td>
                    {order.fullName}
                    <br />
                    <span className="muted">
                      {order.email} · {order.phone}
                    </span>
                    <br />
                    <span className="muted">
                      {order.addressLine1}
                      {order.addressLine2 ? `, ${order.addressLine2}` : ""}, {order.suburb ? `${order.suburb}, ` : ""}
                      {order.city}, {order.province}, {order.postalCode}
                    </span>
                  </td>
                  <td>
                    {order.items.map((item) => (
                      <span key={item.productId} style={{ display: "block" }}>
                        {item.productId} · {item.title}
                        {item.size ? ` · ${item.size}` : ""}
                      </span>
                    ))}
                    {order.note ? <span className="muted">Note: {order.note}</span> : null}
                  </td>
                  <td>{deliveryLabel(order.deliveryMethod)}</td>
                  <td className="num">{formatZAR(order.totalCents)}</td>
                  <td>
                    {order.status}
                    {order.paidAt ? (
                      <>
                        <br />
                        <span className="muted">{order.paidAt.slice(0, 16).replace("T", " ")}</span>
                      </>
                    ) : null}
                  </td>
                  <td>
                    <OrderActions orderId={order.id} status={order.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
