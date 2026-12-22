"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { parseRandToCents } from "@/lib/money";
import type { StoreSettings } from "@/lib/types";

export function SettingsForm({ settings }: { settings: StoreSettings }) {
  const router = useRouter();
  const [flatRate, setFlatRate] = useState(settings.flatShippingCents !== null ? (settings.flatShippingCents / 100).toString() : "");
  const [threshold, setThreshold] = useState(settings.freeShippingThresholdCents !== null ? (settings.freeShippingThresholdCents / 100).toString() : "");
  const [confirmed, setConfirmed] = useState(settings.shippingConfirmed);
  const [announcement, setAnnouncement] = useState(settings.announcement ?? "");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const flatCents = flatRate.trim() === "" ? null : parseRandToCents(flatRate);
    const thresholdCents = threshold.trim() === "" ? null : parseRandToCents(threshold);
    if (flatRate.trim() !== "" && flatCents === null) {
      setMessage({ kind: "error", text: "Enter the delivery rate in rand, for example 75 or 75,50." });
      return;
    }
    if (threshold.trim() !== "" && thresholdCents === null) {
      setMessage({ kind: "error", text: "Enter the free-delivery threshold in rand, for example 1500." });
      return;
    }
    if (confirmed && flatCents === null) {
      setMessage({ kind: "error", text: "Enter a delivery rate before confirming delivery." });
      return;
    }
    setSending(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shippingConfirmed: confirmed,
          flatShippingCents: flatCents,
          freeShippingThresholdCents: thresholdCents,
          announcement: announcement.trim() || null,
        }),
      });
      const payload = (await response.json().catch(() => null)) as { success?: boolean; error?: string } | null;
      if (response.ok && payload?.success) {
        setMessage({ kind: "ok", text: "Settings saved. Checkout readiness updates on the next page load." });
        router.refresh();
      } else {
        setMessage({ kind: "error", text: payload?.error ?? "Could not save the settings." });
      }
    } catch {
      setMessage({ kind: "error", text: "Could not reach the server." });
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="panel" onSubmit={onSubmit} style={{ maxWidth: 640 }}>
      <h2 className="form-section__title">Delivery rates</h2>
      <div className="form-grid form-grid--2">
        <label className="field">
          <span className="field__label">Flat delivery rate in rand</span>
          <input className="input" inputMode="decimal" placeholder="e.g. 75" value={flatRate} onChange={(e) => setFlatRate(e.target.value)} />
          <span className="field__hint">Leave blank while the rate is still [CONFIRM FROM IG].</span>
        </label>
        <label className="field">
          <span className="field__label">Free-delivery threshold in rand</span>
          <input className="input" inputMode="decimal" placeholder="e.g. 1500" value={threshold} onChange={(e) => setThreshold(e.target.value)} />
          <span className="field__hint">Leave blank for no free-delivery offer.</span>
        </label>
      </div>

      <label className="checkbox-line">
        <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
        <span>
          I have confirmed this delivery rate with the shop owner. Online payment stays paused until this is ticked and Paystack is connected.
        </span>
      </label>

      <label className="field">
        <span className="field__label">Announcement shown at checkout (optional)</span>
        <input className="input" maxLength={140} value={announcement} onChange={(e) => setAnnouncement(e.target.value)} />
      </label>

      {message ? (
        <p className={message.kind === "ok" ? "form-status form-status--ok" : "form-status form-status--error"} role="status">
          {message.text}
        </p>
      ) : null}

      <div>
        <button type="submit" className="btn btn-primary" disabled={sending}>
          {sending ? "Saving…" : "Save settings"}
        </button>
      </div>
    </form>
  );
}
