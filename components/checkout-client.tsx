"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ExternalLink } from "lucide-react";
import { DELIVERY_METHODS, SA_PROVINCES, SITE } from "@/lib/config";
import { formatZAR } from "@/lib/money";
import type { StoreSettings } from "@/lib/types";
import { useCart } from "./cart-provider";
import { ProductImage } from "./product-image";

interface Props {
  settings: StoreSettings;
  paymentsReady: boolean;
  shippingReady: boolean;
}

const INITIAL_FORM = {
  fullName: "",
  email: "",
  phone: "",
  addressLine1: "",
  addressLine2: "",
  suburb: "",
  city: "",
  province: "Gauteng",
  postalCode: "",
  deliveryMethod: "paxi",
  note: "",
  agree: false,
};

export function CheckoutClient({ settings, paymentsReady, shippingReady }: Props) {
  const { lines, totals, hydrated, note, clearCart, refresh } = useCart();
  const [form, setForm] = useState(INITIAL_FORM);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = paymentsReady && shippingReady;

  function update<K extends keyof typeof INITIAL_FORM>(key: K, value: (typeof INITIAL_FORM)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || sending || lines.length === 0) return;
    setSending(true);
    setError(null);
    try {
      const response = await fetch("/api/checkout/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          note: [form.note, note].filter((part) => part && part.trim()).join("\n").slice(0, 500),
          items: lines.map((line) => ({ productId: line.productId, quantity: 1 })),
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { success: true; data: { authorizationUrl: string } }
        | { success: false; error?: string }
        | null;
      if (response.ok && payload && "success" in payload && payload.success) {
        clearCart();
        window.location.assign(payload.data.authorizationUrl);
        return;
      }
      setError((payload && "error" in payload && payload.error) || "Could not start the payment. Please try again.");
      void refresh();
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  }

  if (!hydrated) {
    return (
      <div className="container">
        <p className="muted" style={{ paddingBlock: 48 }}>
          Loading your cart…
        </p>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="container">
        <div className="empty-state">
          <h1 className="page-title">Checkout</h1>
          <p className="lead">Your cart is empty. Every piece in the archive is one of one.</p>
          <Link href="/collections" className="btn btn-primary">
            Browse the archive
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="checkout-grid">
        <form className="checkout-form" onSubmit={onSubmit} noValidate={false}>
          <div className="form-section">
            <h2 className="form-section__title">Contact</h2>
            <div className="form-grid form-grid--2">
              <label className="field">
                <span className="field__label">Full name</span>
                <input
                  className="input"
                  name="fullName"
                  autoComplete="name"
                  required
                  minLength={2}
                  maxLength={100}
                  value={form.fullName}
                  onChange={(e) => update("fullName", e.target.value)}
                />
              </label>
              <label className="field">
                <span className="field__label">Email</span>
                <input
                  className="input"
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  value={form.email}
                  onChange={(e) => update("email", e.target.value)}
                />
              </label>
              <label className="field span-2">
                <span className="field__label">Mobile number</span>
                <input
                  className="input"
                  type="tel"
                  name="phone"
                  autoComplete="tel"
                  inputMode="tel"
                  required
                  placeholder="082 123 4567"
                  value={form.phone}
                  onChange={(e) => update("phone", e.target.value)}
                />
                <span className="field__hint">South African mobile number. Used for delivery updates.</span>
              </label>
            </div>
          </div>

          <div className="form-section">
            <h2 className="form-section__title">Delivery address</h2>
            <div className="form-grid form-grid--2">
              <label className="field span-2">
                <span className="field__label">Street address</span>
                <input
                  className="input"
                  name="addressLine1"
                  autoComplete="address-line1"
                  required
                  minLength={4}
                  maxLength={120}
                  value={form.addressLine1}
                  onChange={(e) => update("addressLine1", e.target.value)}
                />
              </label>
              <label className="field span-2">
                <span className="field__label">
                  Apartment, unit or complex <span className="field__hint">Optional</span>
                </span>
                <input
                  className="input"
                  name="addressLine2"
                  autoComplete="address-line2"
                  maxLength={120}
                  value={form.addressLine2}
                  onChange={(e) => update("addressLine2", e.target.value)}
                />
              </label>
              <label className="field">
                <span className="field__label">
                  Suburb <span className="field__hint">Optional</span>
                </span>
                <input
                  className="input"
                  name="suburb"
                  autoComplete="address-level3"
                  maxLength={80}
                  value={form.suburb}
                  onChange={(e) => update("suburb", e.target.value)}
                />
              </label>
              <label className="field">
                <span className="field__label">City</span>
                <input
                  className="input"
                  name="city"
                  autoComplete="address-level2"
                  required
                  minLength={2}
                  maxLength={80}
                  value={form.city}
                  onChange={(e) => update("city", e.target.value)}
                />
              </label>
              <label className="field">
                <span className="field__label">Province</span>
                <select className="select" name="province" value={form.province} onChange={(e) => update("province", e.target.value)}>
                  {SA_PROVINCES.map((province) => (
                    <option key={province} value={province}>
                      {province}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span className="field__label">Postal code</span>
                <input
                  className="input"
                  name="postalCode"
                  autoComplete="postal-code"
                  inputMode="numeric"
                  pattern="\d{4}"
                  required
                  maxLength={4}
                  value={form.postalCode}
                  onChange={(e) => update("postalCode", e.target.value)}
                />
              </label>
            </div>
          </div>

          <div className="form-section">
            <h2 className="form-section__title">Delivery method</h2>
            <div className="radio-list" role="radiogroup" aria-label="Delivery method">
              {DELIVERY_METHODS.map((method) => (
                <label key={method.id} className="radio-option">
                  <input
                    type="radio"
                    name="deliveryMethod"
                    value={method.id}
                    checked={form.deliveryMethod === method.id}
                    onChange={() => update("deliveryMethod", method.id)}
                  />
                  <span className="radio-option__label">
                    <span>{method.label}</span>
                    <span className="radio-option__hint">
                      {shippingReady
                        ? totals.shippingCents === null
                          ? "Rate to confirm"
                          : totals.shippingCents === 0
                            ? "Free delivery"
                            : `${formatZAR(totals.shippingCents)} delivery`
                        : "Rate to be confirmed"}
                    </span>
                  </span>
                </label>
              ))}
            </div>
            <p className="form-note">
              Pickup-point delivery, as offered on the Atelier Rewear Yaga shop.{" "}
              {shippingReady ? null : <span className="confirm">[CONFIRM FROM IG]</span>}
            </p>
          </div>

          <div className="form-section">
            <h2 className="form-section__title">Order note</h2>
            <label className="field">
              <span className="field__label">
                Note for Atelier Rewear <span className="field__hint">Optional</span>
              </span>
              <textarea
                className="textarea"
                name="note"
                maxLength={500}
                value={form.note}
                onChange={(e) => update("note", e.target.value)}
                placeholder="Anything we should know about this order"
              />
            </label>
          </div>

          <div className="form-section">
            <label className="checkbox-line">
              <input type="checkbox" name="agree" checked={form.agree} onChange={(e) => update("agree", e.target.checked)} required />
              <span>
                I agree to the{" "}
                <Link href="/info/terms" className="link-underline">
                  terms
                </Link>{" "}
                and have read the{" "}
                <Link href="/info/returns" className="link-underline">
                  returns policy
                </Link>
                .
              </span>
            </label>

            {error ? (
              <p className="form-status form-status--error" role="alert">
                {error}
              </p>
            ) : null}

            <button type="submit" className="btn btn-primary btn-block" disabled={!ready || sending || !form.agree}>
              {sending ? "Opening secure payment…" : ready ? `Pay ${totals.totalCents !== null ? formatZAR(totals.totalCents) : formatZAR(totals.subtotalCents)} with Paystack` : "Pay online is not open yet"}
            </button>
            <p className="form-note">
              Payments are processed on Paystack&apos;s secure page in South African rand (ZAR). Atelier Rewear never sees your card details. Your order is only marked paid after Paystack confirms the payment on the server.
            </p>
          </div>
        </form>

        <aside className="summary" aria-label="Order summary">
          <h2 className="summary__title">Order summary</h2>
          <ul className="summary__lines">
            {lines.map((line) => (
              <li key={line.productId} className="summary__line">
                <div className="summary__line-media">
                  {line.image ? <ProductImage base={line.image} alt="" sizes="56px" widths={[480]} /> : null}
                </div>
                <div>
                  <p className="summary__line-title">{line.title}</p>
                  <p className="summary__line-meta">
                    {line.productId} · {line.size ? `Size ${line.size}` : "One size"} · Qty 1
                  </p>
                </div>
                <span className="tabular">{formatZAR(line.priceCents)}</span>
              </li>
            ))}
          </ul>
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
          <div className="summary__row summary__row--total">
            <span>{totals.totalCents === null ? "Total before delivery" : "Total"}</span>
            <span>{formatZAR(totals.totalCents ?? totals.subtotalCents)}</span>
          </div>

          {!ready ? (
            <div className="readiness" role="status">
              <p className="readiness__title">Online payment is not open yet</p>
              <p>
                Orders cannot be paid online until the store owner finishes setup. Nothing has been charged.
              </p>
              <ul>
                <li>Paystack {paymentsReady ? "connected" : "not connected yet"}</li>
                <li>Delivery rate {shippingReady ? "confirmed" : "not confirmed yet [CONFIRM FROM IG]"}</li>
              </ul>
              <p>
                To buy this piece now, send a DM to{" "}
                <a href={SITE.instagramUrl} className="link-underline" target="_blank" rel="noopener noreferrer">
                  {SITE.instagramHandle} <ExternalLink size={13} strokeWidth={1.5} aria-hidden="true" style={{ display: "inline", verticalAlign: "-2px" }} />
                </a>{" "}
                or use the{" "}
                <a href={SITE.yagaUrl} className="link-underline" target="_blank" rel="noopener noreferrer">
                  Yaga shop
                </a>
                . {settings.announcement ? settings.announcement : null}
              </p>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
