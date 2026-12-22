"use client";

import Link from "next/link";
import { Minus, Plus } from "lucide-react";
import { formatZAR } from "@/lib/money";
import { useCart } from "./cart-provider";
import { ProductImage } from "./product-image";

export function CartClient() {
  const { lines, totals, hydrated, notice, dismissNotice, openCart, setQuantity, removeItem } = useCart();

  if (!hydrated) {
    return (
      <p className="muted" style={{ paddingBlock: 32 }}>
        Loading your cart…
      </p>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="empty-state">
        <h2 className="empty-state__title">Nothing on the rail yet</h2>
        <p className="lead">Every piece is one of one. When it is gone, it is gone.</p>
        <Link href="/collections" className="btn btn-primary">
          Browse the archive
        </Link>
      </div>
    );
  }

  return (
    <div className="checkout-grid">
      <section aria-label="Cart items" className="stack-16">
        {notice ? (
          <div className="form-status form-status--info" role="status">
            {notice}{" "}
            <button type="button" className="link-underline" onClick={dismissNotice} style={{ fontSize: 13 }}>
              Dismiss
            </button>
          </div>
        ) : null}
        <ul className="stack-16">
          {lines.map((line) => (
            <li key={line.productId} className="cart-line" style={{ gridTemplateColumns: "112px minmax(0, 1fr)" }}>
              <div className="cart-line__media">
                {line.image ? <ProductImage base={line.image} alt={`${line.brand ? `${line.brand} ` : ""}${line.title}`} sizes="112px" widths={[480]} /> : null}
              </div>
              <div className="cart-line__body">
                <p className="card__ticket">
                  <span className="card__code">{line.productId}</span>
                  <span aria-hidden="true">·</span>
                  <span>{line.size ? `Size ${line.size}` : "One size"}</span>
                </p>
                <div className="cart-line__top">
                  <Link href={`/products/${line.slug}`} className="cart-line__title">
                    {line.title}
                  </Link>
                  <span className="cart-line__price">{formatZAR(line.priceCents)}</span>
                </div>
                <div className="qty" role="group" aria-label={`Quantity for ${line.title}`}>
                  <button type="button" className="qty__btn" onClick={() => setQuantity(line.productId, line.quantity - 1)} aria-label="Decrease quantity">
                    <Minus size={14} strokeWidth={1.5} aria-hidden="true" />
                  </button>
                  <span className="qty__value">{line.quantity}</span>
                  <button
                    type="button"
                    className="qty__btn"
                    onClick={() => setQuantity(line.productId, line.quantity + 1)}
                    disabled={line.quantity >= line.maxQuantity}
                    aria-label="Increase quantity"
                  >
                    <Plus size={14} strokeWidth={1.5} aria-hidden="true" />
                  </button>
                </div>
                <p className="qty-hint">One of one. Only 1 available.</p>
                <button type="button" className="cart-line__remove" onClick={() => removeItem(line.productId)}>
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <aside className="summary" aria-label="Cart summary">
        <h2 className="summary__title">Summary</h2>
        <div className="summary__row">
          <span>Subtotal</span>
          <span className="tabular">{formatZAR(totals.subtotalCents)}</span>
        </div>
        <div className="summary__row">
          <span>Delivery</span>
          <span className="tabular">
            {totals.shippingCents === null ? (
              <>
                To confirm <span className="confirm">[CONFIRM FROM IG]</span>
              </>
            ) : totals.shippingCents === 0 ? (
              "Free"
            ) : (
              formatZAR(totals.shippingCents)
            )}
          </span>
        </div>
        {totals.freeShippingThresholdCents !== null ? (
          <p className="form-note">
            {totals.qualifiesForFreeShipping
              ? "Free delivery unlocked on this order."
              : `Add ${formatZAR(totals.freeShippingRemainingCents ?? 0)} more for free delivery.`}
          </p>
        ) : (
          <p className="form-note">
            Free-delivery threshold: <span className="confirm">[CONFIRM FROM IG]</span>
          </p>
        )}
        <Link href="/checkout" className="btn btn-primary btn-block">
          Checkout
        </Link>
        <button type="button" className="link-underline" style={{ fontSize: 14, justifySelf: "center" }} onClick={openCart}>
          Open cart panel
        </button>
      </aside>
    </div>
  );
}
