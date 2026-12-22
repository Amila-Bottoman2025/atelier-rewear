import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmTag } from "@/components/confirm-tag";
import { SITE } from "@/lib/config";

export const metadata: Metadata = {
  title: "Privacy notice",
  description: "How Atelier Rewear handles personal information under South Africa's POPIA: what is collected, why, where it is stored and your rights.",
  alternates: { canonical: "/info/privacy" },
};

export default function PrivacyPage() {
  return (
    <div className="container">
      <article className="prose-page">
        <header className="prose-page__head">
          <p className="eyebrow">Legal · Privacy</p>
          <h1 className="page-title">Privacy notice</h1>
          <p className="lead">
            This notice explains what personal information this storefront collects, why it is needed, and how to exercise your rights under
            the Protection of Personal Information Act (POPIA).
          </p>
        </header>

        <div className="prose">
          <h2>Who is responsible</h2>
          <p>
            {SITE.name} (operated by {SITE.credit}), {SITE.city}, {SITE.region}, South Africa. Email:{" "}
            <a href={`mailto:${SITE.email}`}>{SITE.email}</a> · Phone:{" "}
            <a href={`tel:${SITE.phones[0].replace(/\s+/g, "")}`}>{SITE.phones[0]}</a> /{" "}
            <a href={`tel:${SITE.phones[1].replace(/\s+/g, "")}`}>{SITE.phones[1]}</a>. Registered legal entity name and registration number
            (if applicable): <ConfirmTag />
          </p>

          <h2>What we collect</h2>
          <ul>
            <li>
              <strong>Orders:</strong> name, email, mobile number, delivery address, order contents and notes. This is needed to fulfil and
              deliver your order.
            </li>
            <li>
              <strong>Newsletter:</strong> email address, plus a one-way hash of your IP address to stop abuse.
            </li>
            <li>
              <strong>Contact messages:</strong> name, email, topic, message and a one-way hash of your IP address.
            </li>
            <li>
              <strong>Cart:</strong> your cart and note are kept in your own browser (local storage) and sent to the server only to price the
              cart and start checkout.
            </li>
            <li>
              <strong>Payments:</strong> handled on Paystack&apos;s hosted checkout page. We receive the payment status, amount and reference,
              not your card number.
            </li>
          </ul>

          <h2>Why we use it</h2>
          <p>
            To process and deliver orders, reply to messages, send the newsletter you asked for, prevent abuse of forms, and keep records
            required by law. We do not sell personal information.
          </p>

          <h2>Who processes it for us</h2>
          <ul>
            <li>Cloudflare (hosting and database) stores the storefront data.</li>
            <li>Paystack processes payment details under its own privacy policy.</li>
            <li>Couriers (Paxi, Pudo or Pargo) receive the name, phone number and delivery address needed to deliver your parcel.</li>
          </ul>

          <h2>How long we keep it</h2>
          <p>
            Retention periods for orders, messages and newsletter records: <ConfirmTag />
          </p>

          <h2>Cookies</h2>
          <p>
            This site sets one cookie, and only for the shop owner: a session cookie for the admin area. There are no advertising or
            analytics cookies. Your cart is stored locally in your browser. Read the full{" "}
            <Link href="/info/cookies">cookie policy</Link>.
          </p>

          <h2>Your rights</h2>
          <p>
            Under POPIA, you may ask for access to your personal information, ask us to correct or delete it, withdraw consent for
            newsletter emails at any time, or object to its use. Contact us at{" "}
            <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or{" "}
            <a href={`tel:${SITE.phones[0].replace(/\s+/g, "")}`}>{SITE.phones[0]}</a>. You may also lodge a complaint with the Information
            Regulator of South Africa (<a href="https://inforegulator.org.za" target="_blank" rel="noopener noreferrer">inforegulator.org.za</a>).
          </p>

          <p>
            Questions? <Link href="/info/contact">Send a message</Link>.
          </p>
        </div>
      </article>
    </div>
  );
}
