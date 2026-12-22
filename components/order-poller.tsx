"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** Refreshes a pending order page for a short while so a webhook or callback can land. */
export function OrderPoller({ reference }: { reference: string }) {
  const router = useRouter();
  const [checks, setChecks] = useState(0);

  useEffect(() => {
    if (checks >= 12) return;
    const timer = window.setTimeout(() => {
      setChecks((count) => count + 1);
      router.refresh();
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [checks, router]);

  return (
    <p className="form-note" role="status" aria-live="polite">
      Checking payment status for {reference}
      {checks > 0 ? ` (check ${checks} of 12)` : ""}. You can also refresh this page.
    </p>
  );
}
