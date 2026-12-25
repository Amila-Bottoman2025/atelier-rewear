import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderPoller } from "@/components/order-poller";
import { ProductImage } from "@/components/product-image";
import { deliveryLabel } from "@/lib/config";
import { tryGetReadyDb } from "@/lib/db";
import { formatZAR } from "@/lib/money";
import { getOrderByReference } from "@/lib/orders";
import type { Order, OrderStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false, follow: false },
};

const REFERENCE_PATTERN = /^AW-[A-Z0-9]{6}$/;

const STATUS_COPY: Record<OrderStatus, { label: string; title: string; body: string; tone: "ok" | "warn" | "bad" | "neutral" }> = {
  paid: {
    label: "Paid",
    title: "Payment confirmed",
    body: "Thank you. Your payment is confirmed and the piece is now held for you. We will prepare it for delivery from Johannesburg.",
    tone: "ok",
  },
  fulfilled: {
    label: "Shipped",
    title: "Order on its way",
    body: "This order has been marked as shipped. Use your reference if you need to ask about the parcel.",
    tone: "ok",
  },
  pending: {
    label: "Awaiting payment",
    title: "Waiting for payment confirmation",
    body: "Paystack has not confirmed this payment yet. If you have just paid, this page refreshes by itself for a short while. An order is never marked paid until the payment is confirmed on our server.",
    tone: "warn",
  },
  payment_failed: {
    label: "Payment not completed",
    title: "Payment was not completed",
    body: "No payment was taken. The pieces in this order were returned to the archive, so you can try again from your cart.",
    tone: "bad",
  },
  expired: {
    label: "Expired",
    title: "This order expired",
    body: "Pieces are held for 45 minutes while payment is open. After that they return to the archive. Start a new checkout if the piece is still available.",
    tone: "bad",
  },
  cancelled: {
    label: "Cancelled",
    title: "This order was cancelled",
    body: "The pieces in this order were returned to the archive. Start a new checkout if they are still available.",
    tone: "bad",
  },
};

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-ZA", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Johannesburg" }).format(date);
}

function badgeClass(tone: "ok" | "warn" | "bad" | "neutral"): string {
  if (tone === "ok") return "status-badge status-badge--ok";
  if (tone === "warn") return "status-badge status-badge--warn";
  if (tone === "bad") return "status-badge status-badge--bad";
  return "status-badge";
}

export default async function OrderPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const normalised = reference.trim().toUpperCase();
  if (!REFERENCE_PATTERN.test(normalised)) notFound();

  const db = await tryGetReadyDb();
  if (!db) {
    return (
      <div className="container">
        <div className="order-panel">
          <h1 className="page-title" style={{ fontSize: "clamp(2rem, 4vw, 3rem)" }}>
            Order lookup is not available right now
          </h1>
          <p className="lead">Please try again in a moment, or send us your reference on Instagram.</p>
        </div>
      </div>
    );
  }

  const order: Order | null = await getOrderByReference(db, normalised);
  if (!order) notFound();

  const copy = STATUS_COPY[order.status];

  return (
    <div className="container">
      <div className="order-panel">
        <p className="eyebrow">Order {order.reference}</p>
        <h1 className="page-title" style={{ fontSize: "clamp(2.25rem, 5vw, 3.75rem)" }}>
          {copy.title}
        </h1>
        <div className="row-wrap">
          <span className={badgeClass(copy.tone)}>{copy.label}</span>
          <span className="muted" style={{ fontSize: 14 }}>
            Placed {formatDate(order.createdAt)}
          </span>
        </div>
        <p className="lead">{copy.body}</p>
        {order.status === "pending" ? <OrderPoller reference={order.reference} /> : null}

        <div className="kv">
          <ul className="summary__lines">
            {order.items.map((item) => (
              <li key={item.productId} className="summary__line">
                <div className="summary__line-media">
                  {item.image ? <ProductImage base={item.image} alt="" sizes="56px" widths={[480]} hideOnError /> : null}
                </div>
                <div>
                  <p className="summary__line-title">{item.title}</p>
                  <p className="summary__line-meta">
                    {item.productId} · {item.size ? `Size ${item.size}` : "One size"} · Qty {item.quantity}
                  </p>
                </div>
                <span className="tabular">{formatZAR(item.priceCents * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="stack-12" style={{ borderTop: "1px solid var(--line)", paddingTop: 12 }}>
            <div className="kv__row">
              <dt>Subtotal</dt>
              <dd>{formatZAR(order.subtotalCents)}</dd>
            </div>
            <div className="kv__row">
              <dt>Delivery ({deliveryLabel(order.deliveryMethod)})</dt>
              <dd>{order.shippingCents === 0 ? "Free" : formatZAR(order.shippingCents)}</dd>
            </div>
            <div className="kv__row" style={{ fontWeight: 600, color: "var(--ink)" }}>
              <dt>Total</dt>
              <dd>{formatZAR(order.totalCents)}</dd>
            </div>
          </dl>
        </div>

        <div className="kv">
          <dl className="stack-12">
            <div className="kv__row">
              <dt>Name</dt>
              <dd>{order.fullName}</dd>
            </div>
            <div className="kv__row">
              <dt>Email</dt>
              <dd>{order.email}</dd>
            </div>
            <div className="kv__row">
              <dt>Delivery address</dt>
              <dd>
                {order.addressLine1}
                {order.addressLine2 ? `, ${order.addressLine2}` : ""}
                {order.suburb ? `, ${order.suburb}` : ""}, {order.city}, {order.province}, {order.postalCode}
              </dd>
            </div>
            <div className="kv__row">
              <dt>Delivery method</dt>
              <dd>{deliveryLabel(order.deliveryMethod)}</dd>
            </div>
            {order.note ? (
              <div className="kv__row">
                <dt>Note</dt>
                <dd>{order.note}</dd>
              </div>
            ) : null}
            <div className="kv__row">
              <dt>Payment</dt>
              <dd>{order.status === "paid" || order.status === "fulfilled" ? `Paystack · confirmed ${formatDate(order.paidAt)}` : "Paystack · not confirmed"}</dd>
            </div>
          </dl>
        </div>

        <div className="row-wrap">
          <Link href="/collections" className="btn btn-primary">
            Keep browsing
          </Link>
          <Link href="/info/contact" className="btn btn-secondary">
            Ask about this order
          </Link>
        </div>
      </div>
    </div>
  );
}
