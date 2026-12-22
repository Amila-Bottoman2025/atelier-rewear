"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CATEGORIES } from "@/lib/config";
import { parseRandToCents } from "@/lib/money";

export function NewProductForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [brand, setBrand] = useState("");
  const [department, setDepartment] = useState("men");
  const [category, setCategory] = useState("tshirts");
  const [price, setPrice] = useState("");
  const [size, setSize] = useState("");
  const [condition, setCondition] = useState("Like New");
  const [detail, setDetail] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const cents = parseRandToCents(price);
    if (cents === null) {
      setMessage({ kind: "error", text: "Enter the price in rand, for example 1299." });
      return;
    }
    setSending(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          brand: brand.trim() || null,
          department,
          category,
          priceCents: cents,
          size: size.trim() || null,
          condition,
          stock: 1,
          status: "draft",
          details: detail
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean),
          confirm: size.trim() ? [] : ["size"],
          confirmNote: null,
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { success: true; data: { id: string; slug: string } }
        | { success: false; error?: string }
        | null;
      if (response.ok && payload && "success" in payload && payload.success) {
        setMessage({ kind: "ok", text: `Saved as draft ${payload.data.id}. Add photos and details, then set it to active.` });
        setTitle("");
        setBrand("");
        setPrice("");
        setSize("");
        setDetail("");
        router.refresh();
      } else {
        setMessage({ kind: "error", text: (payload && "error" in payload && payload.error) || "Could not create the product." });
      }
    } catch {
      setMessage({ kind: "error", text: "Could not reach the server." });
    } finally {
      setSending(false);
    }
  }

  return (
    <details className="panel">
      <summary style={{ cursor: "pointer", fontWeight: 600, minHeight: 28 }}>Add a piece</summary>
      <form className="stack-16" onSubmit={onSubmit} style={{ paddingTop: 16 }}>
        <div className="form-grid form-grid--2">
          <label className="field">
            <span className="field__label">Title</span>
            <input className="input" required minLength={2} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="field">
            <span className="field__label">Brand</span>
            <input className="input" maxLength={60} value={brand} onChange={(e) => setBrand(e.target.value)} />
          </label>
          <label className="field">
            <span className="field__label">Department</span>
            <select className="select" value={department} onChange={(e) => setDepartment(e.target.value)}>
              <option value="women">Women</option>
              <option value="men">Men</option>
            </select>
          </label>
          <label className="field">
            <span className="field__label">Category</span>
            <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field__label">Price in rand</span>
            <input className="input" inputMode="decimal" required value={price} onChange={(e) => setPrice(e.target.value)} />
          </label>
          <label className="field">
            <span className="field__label">Size</span>
            <input className="input" maxLength={12} value={size} onChange={(e) => setSize(e.target.value)} />
          </label>
          <label className="field">
            <span className="field__label">Condition</span>
            <select className="select" value={condition} onChange={(e) => setCondition(e.target.value)}>
              <option value="New">New</option>
              <option value="Like New">Like New</option>
              <option value="Good">Good</option>
              <option value="Fair">Fair</option>
            </select>
          </label>
          <label className="field span-2">
            <span className="field__label">First detail line</span>
            <input className="input" maxLength={200} value={detail} onChange={(e) => setDetail(e.target.value)} />
          </label>
        </div>
        {message ? (
          <p className={message.kind === "ok" ? "form-status form-status--ok" : "form-status form-status--error"} role="status">
            {message.text}
          </p>
        ) : null}
        <div>
          <button type="submit" className="btn btn-primary" disabled={sending}>
            {sending ? "Saving…" : "Create draft"}
          </button>
        </div>
      </form>
    </details>
  );
}
