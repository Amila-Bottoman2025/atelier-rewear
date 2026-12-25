import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/config";
import { tryGetReadyDb } from "@/lib/db";
import { readDeliverySummary } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Terms of sale",
  description: "Terms of sale for the ATELIER REWARE storefront: orders, prices in ZAR, Paystack payments, delivery and returns.",
  alternates: { canonical: "/info/terms" },
};

export default async function TermsPage() {
  const db = await tryGetReadyDb();
  const deliverySentence = (await readDeliverySummary(db)).sentence;

  return (
    <div className="container">
      <article className="prose-page">
        <header className="prose-page__head">
          <p className="eyebrow">Legal · Terms</p>
          <h1 className="page-title">Terms of sale</h1>
          <p className="lead">
            These terms cover purchases from this storefront. Where a detail is still being confirmed by the shop owner, it is marked as a
            placeholder rather than invented.
          </p>
        </header>

        <div className="prose">
          <h2>1. Who you are buying from</h2>
          <p>
            {SITE.name} (operated by {SITE.credit}), {SITE.city}, {SITE.region}, South Africa. Email:{" "}
            <a href={`mailto:${SITE.email}`}>{SITE.email}</a> · Phone:{" "}
            <a href={`tel:${SITE.phones[0].replace(/\s+/g, "")}`}>{SITE.phones[0]}</a> /{" "}
            <a href={`tel:${SITE.phones[1].replace(/\s+/g, "")}`}>{SITE.phones[1]}</a>. Legal entity name, registration number and service
            address is available on request.
          </p>

          <h2>2. Pieces and brand independence</h2>
          <p>
            Every piece is pre-loved and one of one, except where a listing states it is new. Condition is graded on the product page and the
            photos show the actual piece. Colours and fit can look different on your screen; ask for measurements before buying if you are
            unsure. {SITE.name} is an independent pre-loved reseller and is not affiliated with, sponsored by, or endorsed by any of the
            designer brands listed.
          </p>

          <h2>3. Prices</h2>
          <p>
            All prices are in South African rand (ZAR) and include VAT where it applies. Delivery is shown separately at checkout. If a price
            or description is clearly wrong, we may cancel and refund the order.
          </p>

          <h2>4. Orders and payment</h2>
          <p>
            Placing an order holds the piece for 45 minutes. Payment is taken on Paystack&apos;s hosted checkout page. An order is only
            accepted and marked paid after Paystack confirms the payment to our server. If payment fails or the hold expires, the piece
            returns to the archive.
          </p>

          <h2>5. Delivery</h2>
          <p>
            Delivery is through Paxi, Pudo or Pargo pickup points. Direct orders ship within 24 to 48 hours, with a Friday 5pm cutoff.{" "}
            {deliverySentence ? `${deliverySentence} ` : ""} 
            Tracking is shared through the delivery method you choose. Timeframes and other details are set out on the{" "}
            <Link href="/info/shipping">shipping page</Link>.
          </p>

          <h2>6. Returns and exchanges</h2>
          <p>
            Returns are not accepted. Exchanges are allowed within 2 days of receiving the item, and the buyer pays the return courier. All sale
            items and bags are final sale. If a piece arrives defective or not as described and the fault is ours, a return is accepted with
            proof of the fault. The full policy is on the <Link href="/info/returns">returns page</Link>.
          </p>

          <h2>7. Consumer rights and cooling-off period</h2>
          <p>
            Nothing in these terms limits rights you have under the Consumer Protection Act 68 of 2008 (CPA) or the Electronic Communications
            and Transactions Act 25 of 2002 (ECTA). Under Section 44 of ECTA, you may cancel an eligible online transaction within 7 days of
            receiving the goods without penalty (subject to returning the piece in its original, unworn condition with tags intact and
            covering direct return courier costs, unless the piece is defective or not as described).
          </p>

          <h2>8. Privacy and cookies</h2>
          <p>
            How personal information is handled is set out in the <Link href="/info/privacy">privacy notice</Link> and{" "}
            <Link href="/info/cookies">cookie policy</Link>.
          </p>

          <h2>9. Governing law</h2>
          <p>These terms are governed by the laws of the Republic of South Africa.</p>

          <p>
            Questions? <Link href="/info/contact">Send a message</Link> or DM {SITE.instagramHandle}.
          </p>
        </div>
      </article>
    </div>
  );
}
