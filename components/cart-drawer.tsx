"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import { formatZAR } from "@/lib/money";
import { useCart } from "./cart-provider";
import { ProductImage } from "./product-image";

export function CartDrawer() {
  const { lines, totals, settings, isOpen, notice, note, closeCart, setQuantity, removeItem, setNote, dismissNotice } = useCart();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [promoInput, setPromoInput] = useState("");
  const [promoMessage, setPromoMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    document.body.classList.add("no-scroll");
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 40);

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeCart();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea, input:not([disabled]), select, [tabindex]:not([tabindex="-1"])',
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
      document.body.classList.remove("no-scroll");
    };
  }, [isOpen, closeCart]);

  const progress = (() => {
    if (totals.freeShippingThresholdCents === null || totals.freeShippingThresholdCents <= 0) return 0;
    return Math.min(1, totals.subtotalCents / totals.freeShippingThresholdCents);
  })();

  return (
    <>
      <div
        className={isOpen ? "cart-scrim cart-scrim--open" : "cart-scrim"}
        onClick={closeCart}
        aria-hidden="true"
        style={{ pointerEvents: isOpen ? "auto" : "none" }}
      />
      <div
        ref={panelRef}
        className={isOpen ? "cart-drawer cart-drawer--open" : "cart-drawer"}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        aria-hidden={!isOpen}
        inert={!isOpen}
      >
        <div className="cart-drawer__head">
          <h2 id="cart-title" className="cart-drawer__title">
            Your cart {totals.itemCount > 0 ? <span className="mono" style={{ fontSize: 14, color: "var(--ink-3)" }}>({totals.itemCount})</span> : null}
          </h2>
          <button ref={closeRef} type="button" className="icon-btn" onClick={closeCart} aria-label="Close cart">
            <X size={20} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        <div className="cart-drawer__body">
          {notice ? (
            <div className="form-status form-status--info" role="status">
              {notice}{" "}
              <button type="button" className="link-underline" onClick={dismissNotice} style={{ fontSize: 13 }}>
                Dismiss
              </button>
            </div>
          ) : null}

          {lines.length === 0 ? (
            <div className="cart-empty">
              <p className="cart-empty__title">Nothing on the rail yet</p>
              <p className="muted">Every piece is one of one. When it is gone, it is gone.</p>
              <Link href="/collections" className="btn btn-primary" onClick={closeCart}>
                Browse the archive
              </Link>
            </div>
          ) : (
            <>
              <div className="ship-meter">
                {totals.freeShippingThresholdCents !== null ? (
                  <>
                    <p>
                      {totals.qualifiesForFreeShipping
                        ? "Free delivery unlocked on this order."
                        : `Add ${formatZAR(totals.freeShippingRemainingCents ?? 0)} more for free delivery.`}
                    </p>
                    <div className="ship-meter__track" role="presentation">
                      <div className="ship-meter__fill" style={{ transform: `scaleX(${progress})` }} />
                    </div>
                  </>
                ) : (
                  <p>
                    Free-delivery threshold{" "}
                    <span className="confirm" title="The free-delivery threshold still needs to be confirmed">
                      [CONFIRM FROM IG]
                    </span>
                  </p>
                )}
              </div>

              <ul className="stack-16" aria-label="Cart items">
                {lines.map((line) => (
                  <li key={line.productId} className="cart-line">
                    <div className="cart-line__media">
                      {line.image ? (
                        <ProductImage base={line.image} alt={`${line.brand ? `${line.brand} ` : ""}${line.title}`} sizes="84px" widths={[480]} />
                      ) : null}
                    </div>
                    <div className="cart-line__body">
                      <p className="card__ticket">
                        <span className="card__code">{line.productId}</span>
                        <span aria-hidden="true">·</span>
                        <span>{line.size ? `Size ${line.size}` : "Size to confirm"}</span>
                      </p>
                      <div className="cart-line__top">
                        <Link href={`/products/${line.slug}`} className="cart-line__title" onClick={closeCart}>
                          {line.title}
                        </Link>
                        <span className="cart-line__price">{formatZAR(line.priceCents * line.quantity)}</span>
                      </div>
                      <div className="qty" role="group" aria-label={`Quantity for ${line.title}`}>
                        <button
                          type="button"
                          className="qty__btn"
                          onClick={() => setQuantity(line.productId, line.quantity - 1)}
                          aria-label={line.quantity === 1 ? `Remove ${line.title}` : `Decrease quantity of ${line.title}`}
                        >
                          <Minus size={14} strokeWidth={1.5} aria-hidden="true" />
                        </button>
                        <span className="qty__value" aria-live="polite">
                          {line.quantity}
                        </span>
                        <button
                          type="button"
                          className="qty__btn"
                          onClick={() => setQuantity(line.productId, line.quantity + 1)}
                          disabled={line.quantity >= line.maxQuantity}
                          aria-label={`Increase quantity of ${line.title}`}
                          title={line.quantity >= line.maxQuantity ? "One of one: only one available" : undefined}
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

              <details>
                <summary className="link-underline" style={{ cursor: "pointer", fontSize: 14, color: "var(--ink-2)", minHeight: 32 }}>
                  Add a note or promo code
                </summary>
                <div className="stack-12" style={{ paddingTop: 12 }}>
                  <label className="field">
                    <span className="field__label">Order note</span>
                    <textarea
                      className="textarea"
                      value={note}
                      onChange={(event) => setNote(event.target.value.slice(0, 500))}
                      placeholder="Delivery instructions or a question about this piece"
                      maxLength={500}
                    />
                  </label>
                  <div className="form-row">
                    <label className="field" style={{ flex: "1 1 160px" }}>
                      <span className="field__label">Promo code</span>
                      <input
                        className="input"
                        value={promoInput}
                        onChange={(event) => {
                          setPromoInput(event.target.value.slice(0, 24));
                          setPromoMessage(null);
                        }}
                        placeholder="Code"
                        maxLength={24}
                      />
                    </label>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ alignSelf: "end" }}
                      onClick={() =>
                        setPromoMessage(
                          promoInput.trim()
                            ? "Promo codes are not set up yet. [CONFIRM FROM IG]"
                            : "Enter a code first, or leave it blank.",
                        )
                      }
                    >
                      Apply
                    </button>
                  </div>
                  {promoMessage ? (
                    <p className="form-note" role="status">
                      {promoMessage}
                    </p>
                  ) : null}
                </div>
              </details>
            </>
          )}
        </div>

        {lines.length > 0 ? (
          <div className="cart-drawer__foot">
            <div className="cart-total-row">
              <span>Subtotal</span>
              <strong>{formatZAR(totals.subtotalCents)}</strong>
            </div>
            <p className="form-note">
              {totals.shippingCents === null
                ? "Delivery is added at checkout once rates are confirmed."
                : totals.shippingCents === 0
                  ? "Delivery: free on this order."
                  : `Delivery: ${formatZAR(totals.shippingCents)}.`}{" "}
              {settings.shippingConfirmed ? null : (
                <span className="confirm">[CONFIRM FROM IG]</span>
              )}
            </p>
            <Link href="/checkout" className="btn btn-primary btn-block" onClick={closeCart}>
              Checkout
            </Link>
            <button type="button" className="link-underline" style={{ fontSize: 14, justifySelf: "center" }} onClick={closeCart}>
              Keep browsing
            </button>
          </div>
        ) : null}
      </div>
    </>
  );
}
