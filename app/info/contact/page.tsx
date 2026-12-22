import type { Metadata } from "next";
import { ContactForm } from "@/components/contact-form";
import { ConfirmTag } from "@/components/confirm-tag";
import { SITE } from "@/lib/config";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact Atelier Rewear about a piece, sizing, an order or a return. Send a message or DM @atelierreware on Instagram.",
  alternates: { canonical: "/info/contact" },
};

export default function ContactPage() {
  return (
    <div className="container">
      <article className="prose-page">
        <header className="prose-page__head">
          <p className="eyebrow">Help · Contact</p>
          <h1 className="page-title">Contact</h1>
          <p className="lead">Questions about a piece, measurements, an order or a return? Send a message and include the product or order code.</p>
        </header>

        <ContactForm />

        <div className="prose">
          <h2>Other ways to reach us</h2>
          <ul>
            <li>
              <strong>Instagram DM:</strong>{" "}
              <a href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer">
                {SITE.instagramHandle}
              </a>{" "}
              — the archive asks buyers to DM to enquire or purchase.
            </li>
            <li>
              <strong>Yaga shop chat:</strong>{" "}
              <a href={SITE.yagaUrl} target="_blank" rel="noopener noreferrer">
                yaga.co.za/atelier-rewear
              </a>
            </li>
            <li>
              <strong>Email:</strong>{" "}
              <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
            </li>
            <li>
              <strong>Phone:</strong>{" "}
              <a href={`tel:${SITE.phones[0].replace(/\s+/g, "")}`}>{SITE.phones[0]}</a>
              {" · "}
              <a href={`tel:${SITE.phones[1].replace(/\s+/g, "")}`}>{SITE.phones[1]}</a>
            </li>
            <li>
              <strong>Response time:</strong> <ConfirmTag />
            </li>
            <li>
              <strong>Based in:</strong> {SITE.city}, {SITE.region}, South Africa. No walk-in store; in-person collection is not offered.
            </li>
          </ul>
          <p className="muted" style={{ fontSize: 14 }}>
            Messages sent through this form are stored so we can reply. Read the{" "}
            <a href="/info/privacy">privacy notice</a>.
          </p>
        </div>
      </article>
    </div>
  );
}
