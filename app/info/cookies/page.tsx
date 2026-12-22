import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/config";

export const metadata: Metadata = {
  title: "Cookie policy",
  description: "How Atelier Rewear uses cookies and browser local storage: strictly necessary storage only, no advertising or tracking cookies.",
  alternates: { canonical: "/info/cookies" },
};

export default function CookiesPage() {
  return (
    <div className="container">
      <article className="prose-page">
        <header className="prose-page__head">
          <p className="eyebrow">Legal · Cookies</p>
          <h1 className="page-title">Cookie policy</h1>
          <p className="lead">
            Atelier Rewear keeps browser storage minimal. This page explains what cookies and local storage this storefront uses, why they
            are needed, and your choices.
          </p>
        </header>

        <div className="prose">
          <h2>1. What we use</h2>
          <ul>
            <li>
              <strong>Shopping cart (browser local storage):</strong> Your cart items and optional order note are saved in your browser&apos;s
              local storage so your selection stays intact while you browse. This is strictly necessary for the cart to work.
            </li>
            <li>
              <strong>Admin session cookie (shop owner only):</strong> An <code>HttpOnly</code>, <code>Secure</code>,{" "}
              <code>SameSite=Strict</code> cookie (<code>ar_admin</code>) is set only when the shop owner signs into the admin area. It is
              never set for shoppers.
            </li>
          </ul>

          <h2>2. Analytics, advertising and third-party embeds</h2>
          <p>
            This storefront does not load third-party advertising trackers, social media pixels, or embedded third-party frames. When hosted
            on Freebuff / Cloudflare, the edge network may collect cookieless, aggregated page-view metrics without setting tracking cookies
            on your device.
          </p>
          <p>
            When you proceed to payment, you are redirected to Paystack&apos;s hosted checkout page, which operates under Paystack&apos;s own
            cookie and privacy policies.
          </p>

          <h2>3. Do you need to accept a cookie banner?</h2>
          <p>
            Because this storefront uses only strictly necessary storage for your shopping cart (and an owner-only admin session cookie), no
            advertising or tracking consent banner is required. If optional analytics or marketing cookies are ever added in the future, we
            will ask for your prior opt-in consent before setting them.
          </p>

          <h2>4. Managing cookies and local storage</h2>
          <p>
            You can clear or block cookies and site storage at any time in your browser settings. Blocking local storage will prevent the
            shopping cart from remembering items between page loads.
          </p>

          <h2>5. Contact</h2>
          <p>
            Questions about this policy? Email <a href={`mailto:${SITE.email}`}>{SITE.email}</a>, call{" "}
            <a href={`tel:${SITE.phones[0].replace(/\s+/g, "")}`}>{SITE.phones[0]}</a> or{" "}
            <a href={`tel:${SITE.phones[1].replace(/\s+/g, "")}`}>{SITE.phones[1]}</a>, or{" "}
            <Link href="/info/contact">send a message</Link>. See also our <Link href="/info/privacy">privacy notice</Link>.
          </p>
        </div>
      </article>
    </div>
  );
}
