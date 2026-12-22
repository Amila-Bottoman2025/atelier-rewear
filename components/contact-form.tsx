"use client";

import { useState, type FormEvent } from "react";

export function ContactForm() {
  const [state, setState] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({ name: "", email: "", subject: "order", message: "", company: "" });
  const [consent, setConsent] = useState(false);

  function field(key: keyof typeof form) {
    return {
      value: form[key],
      onChange: (event: { target: { value: string } }) => setForm((prev) => ({ ...prev, [key]: event.target.value })),
    };
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;
    setState("sending");
    setMessage("");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, consent }),
      });
      const payload = (await response.json().catch(() => null)) as { success?: boolean; data?: { message?: string }; error?: string } | null;
      if (response.ok && payload?.success) {
        setState("ok");
        setMessage(payload.data?.message ?? "Message received.");
        setForm({ name: "", email: "", subject: "order", message: "", company: "" });
        setConsent(false);
      } else {
        setState("error");
        setMessage(payload?.error ?? "Could not send the message. Please try again.");
      }
    } catch {
      setState("error");
      setMessage("Could not reach the server. Check your connection and try again.");
    }
  }

  return (
    <form className="checkout-form" onSubmit={onSubmit}>
      <div className="form-grid form-grid--2">
        <label className="field">
          <span className="field__label">Name</span>
          <input className="input" name="name" autoComplete="name" required minLength={2} maxLength={80} {...field("name")} />
        </label>
        <label className="field">
          <span className="field__label">Email</span>
          <input className="input" type="email" name="email" autoComplete="email" required maxLength={254} {...field("email")} />
        </label>
        <label className="field span-2">
          <span className="field__label">Topic</span>
          <select className="select" name="subject" {...field("subject")}>
            <option value="order">An order or a piece</option>
            <option value="sizing">Sizing and measurements</option>
            <option value="returns">Returns or exchanges</option>
            <option value="other">Something else</option>
          </select>
        </label>
        <label className="field span-2">
          <span className="field__label">
            Message <span className="field__hint">Up to 3000 characters</span>
          </span>
          <textarea className="textarea" name="message" required minLength={10} maxLength={3000} rows={6} {...field("message")} />
        </label>
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="contact-company">Company</label>
          <input id="contact-company" name="company" tabIndex={-1} autoComplete="off" {...field("company")} />
        </div>
      </div>
      <label className="checkbox-line">
        <input
          type="checkbox"
          name="consent"
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
          required
        />
        <span>
          I consent to Atelier Rewear storing and using my details to reply to this enquiry, in line with the{" "}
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
      <div className="row-wrap">
        <button type="submit" className="btn btn-primary" disabled={state === "sending"}>
          {state === "sending" ? "Sending…" : "Send message"}
        </button>
        <span className="form-note">We reply to messages at the email address you leave here.</span>
      </div>
    </form>
  );
}
