"use client";

import { useState, type FormEvent } from "react";

export function NewsletterForm({ source = "home" }: { source?: "home" | "footer" }) {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [company, setCompany] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;
    setState("sending");
    setMessage("");
    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source, consent, company }),
      });
      const payload = (await response.json().catch(() => null)) as { success?: boolean; data?: { message?: string }; error?: string } | null;
      if (response.ok && payload?.success) {
        setState("ok");
        setMessage(payload.data?.message ?? "You are on the list.");
        setEmail("");
        setConsent(false);
      } else {
        setState("error");
        setMessage(payload?.error ?? "Something went wrong. Please try again.");
      }
    } catch {
      setState("error");
      setMessage("Could not reach the server. Check your connection and try again.");
    }
  }

  return (
    <form className="newsletter__form" onSubmit={onSubmit} noValidate={false}>
      <div className="form-row">
        <label className="sr-only" htmlFor={`newsletter-email-${source}`}>
          Email address
        </label>
        <input
          id={`newsletter-email-${source}`}
          className="input"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          required
          maxLength={254}
          placeholder="you@example.co.za"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-describedby={`newsletter-note-${source}`}
        />
        <div className="sr-only" aria-hidden="true">
          <label htmlFor={`newsletter-company-${source}`}>Company</label>
          <input
            id={`newsletter-company-${source}`}
            name="company"
            tabIndex={-1}
            autoComplete="off"
            value={company}
            onChange={(event) => setCompany(event.target.value)}
          />
        </div>
        <button type="submit" className="btn btn-primary" disabled={state === "sending"}>
          {state === "sending" ? "Joining…" : state === "ok" ? "Joined" : "Join the list"}
        </button>
      </div>
      <label className="checkbox-line" style={{ marginTop: 10 }}>
        <input type="checkbox" name="consent" checked={consent} onChange={(event) => setConsent(event.target.checked)} required />
        <span>
          I agree to receive new-arrival emails from ATELIER REWARE and have read the{" "}
          <a href="/info/privacy" className="link-underline">
            privacy notice
          </a>
          .
        </span>
      </label>
      {message ? (
        <p className={state === "ok" ? "form-status form-status--ok" : "form-status form-status--error"} role="status">
          {message}
        </p>
      ) : null}
      <p id={`newsletter-note-${source}`} className="form-note">
        We use your email only to announce new arrivals. Unsubscribe at any time. Read the{" "}
        <a href="/info/privacy" className="link-underline">
          privacy notice
        </a>
        .
      </p>
    </form>
  );
}
