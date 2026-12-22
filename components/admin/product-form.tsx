"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CATEGORIES } from "@/lib/config";
import { formatZAR, parseRandToCents } from "@/lib/money";
import type { Product } from "@/lib/types";

const CONFIRM_FIELDS = ["size", "brand", "colour", "fit"] as const;

export function ProductForm({ product }: { product: Product }) {
  const router = useRouter();
  const [title, setTitle] = useState(product.title);
  const [brand, setBrand] = useState(product.brand ?? "");
  const [department, setDepartment] = useState(product.department);
  const [category, setCategory] = useState(product.category);
  const [price, setPrice] = useState((product.priceCents / 100).toString());
  const [size, setSize] = useState(product.size ?? "");
  const [condition, setCondition] = useState(product.condition);
  const [stock, setStock] = useState(String(product.stock));
  const [status, setStatus] = useState(product.status);
  const [details, setDetails] = useState(product.details.join("\n"));
  const [confirm, setConfirm] = useState<string[]>(product.confirm);
  const [confirmNote, setConfirmNote] = useState(product.confirmNote ?? "");
  const [images, setImages] = useState(product.images.join("\n"));
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  function toggleConfirm(field: string) {
    setConfirm((prev) => (prev.includes(field) ? prev.filter((f) => f !== field) : [...prev, field]));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const cents = parseRandToCents(price);
    if (cents === null) {
      setMessage({ kind: "error", text: "Enter the price in rand, for example 1299 or 1299,50." });
      return;
    }
    setSending(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/products/${encodeURIComponent(product.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          brand: brand.trim() || null,
          department,
          category,
          priceCents: cents,
          size: size.trim() || null,
          condition,
          stock: Math.min(1, Math.max(0, Number(stock) || 0)),
          status,
          details: details
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean),
          confirm,
          confirmNote: confirmNote.trim() || null,
          images: images
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean),
        }),
      });
      const payload = (await response.json().catch(() => null)) as { success?: boolean; error?: string } | null;
      if (response.ok && payload?.success) {
        setMessage({ kind: "ok", text: "Saved. The storefront updates on the next page load." });
        router.refresh();
      } else {
        setMessage({ kind: "error", text: payload?.error ?? "Could not save the product." });
      }
    } catch {
      setMessage({ kind: "error", text: "Could not reach the server." });
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="panel" onSubmit={onSubmit}>
      <div className="row-wrap" style={{ justifyContent: "space-between" }}>
        <h2 className="form-section__title" style={{ borderBottom: 0, paddingBottom: 0 }}>
          {product.id} · {product.title}
        </h2>
        <span className="mono" style={{ color: "var(--ink-3)", fontSize: 13 }}>
          {formatZAR(product.priceCents)} · stock {product.stock}
        </span>
      </div>

      <div className="form-grid form-grid--2">
        <label className="field span-2">
          <span className="field__label">Title</span>
          <input className="input" required minLength={2} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="field">
          <span className="field__label">Brand (blank means to confirm)</span>
          <input className="input" maxLength={60} value={brand} onChange={(e) => setBrand(e.target.value)} />
        </label>
        <label className="field">
          <span className="field__label">Category</span>
          <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
            {[...new Set([category, ...CATEGORIES.map((c) => c.id)])].map((id) => (
              <option key={id} value={id}>
                {CATEGORIES.find((c) => c.id === id)?.label ?? id}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field__label">Department</span>
          <select className="select" value={department} onChange={(e) => setDepartment(e.target.value as "women" | "men")}>
            <option value="women">Women</option>
            <option value="men">Men</option>
          </select>
        </label>
        <label className="field">
          <span className="field__label">Price in rand</span>
          <input className="input" inputMode="decimal" required value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>
        <label className="field">
          <span className="field__label">Size (blank for bags or unknown)</span>
          <input className="input" maxLength={12} value={size} onChange={(e) => setSize(e.target.value)} />
        </label>
        <label className="field">
          <span className="field__label">Condition</span>
          <select className="select" value={condition} onChange={(e) => setCondition(e.target.value)}>
            {[...new Set([condition, "New", "Like New", "Good", "Fair"])].map((grade) => (
              <option key={grade} value={grade}>
                {grade}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field__label">Stock (0 or 1: archive pieces are one of one)</span>
          <input className="input" type="number" min={0} max={1} step={1} value={stock} onChange={(e) => setStock(e.target.value)} />
        </label>
        <label className="field">
          <span className="field__label">Listing status</span>
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value as Product["status"])}>
            <option value="active">Active (visible in the shop)</option>
            <option value="draft">Draft (hidden)</option>
            <option value="archived">Archived (sold or retired)</option>
          </select>
        </label>
      </div>

      <label className="field">
        <span className="field__label">Details (one per line, shown on the product page)</span>
        <textarea className="textarea" rows={5} value={details} onChange={(e) => setDetails(e.target.value)} />
      </label>

      <div className="field">
        <span className="field__label">Needs confirmation from Instagram (keeps the SKU out of structured data)</span>
        <div className="chip-group">
          {CONFIRM_FIELDS.map((field) => (
            <button key={field} type="button" className="chip" aria-pressed={confirm.includes(field)} onClick={() => toggleConfirm(field)}>
              {field}
            </button>
          ))}
        </div>
      </div>

      <label className="field">
        <span className="field__label">Confirmation note (shown to shoppers in a warning box)</span>
        <textarea className="textarea" rows={2} maxLength={300} value={confirmNote} onChange={(e) => setConfirmNote(e.target.value)} />
      </label>

      <label className="field">
        <span className="field__label">Image base paths (one per line, e.g. /media/products/k9g0bqh9558/01)</span>
        <textarea className="textarea" rows={3} value={images} onChange={(e) => setImages(e.target.value)} />
        <span className="field__hint">Each base path needs -480.webp, -960.webp, -1440.webp (first image only) and -avif.avif files under public/media/products.</span>
      </label>

      {message ? (
        <p className={message.kind === "ok" ? "form-status form-status--ok" : "form-status form-status--error"} role="status">
          {message.text}
        </p>
      ) : null}

      <div className="row-wrap">
        <button type="submit" className="btn btn-primary" disabled={sending}>
          {sending ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
