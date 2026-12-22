"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function OrderActions({ orderId, status }: { orderId: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function act(action: "fulfill" | "cancel") {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const payload = (await response.json().catch(() => null)) as { success?: boolean; error?: string } | null;
      if (!response.ok || !payload?.success) setError(payload?.error ?? "Could not update the order.");
      router.refresh();
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  if (status === "paid") {
    return (
      <span className="row-wrap" style={{ gap: 8 }}>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => act("fulfill")} disabled={busy}>
          Mark shipped
        </button>
        {error ? <span className="field__error">{error}</span> : null}
      </span>
    );
  }
  if (status === "pending" || status === "payment_failed" || status === "expired") {
    return (
      <span className="row-wrap" style={{ gap: 8 }}>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => act("cancel")} disabled={busy}>
          Cancel order
        </button>
        {error ? <span className="field__error">{error}</span> : null}
      </span>
    );
  }
  return <span className="muted">—</span>;
}
