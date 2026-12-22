import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmTag } from "@/components/confirm-tag";
import { SITE } from "@/lib/config";

export const metadata: Metadata = {
  title: "Returns and exchanges",
  description:
    "Atelier Rewear returns and exchanges. The full policy is being confirmed from Instagram; this page shows what is known and what is still a placeholder.",
  alternates: { canonical: "/info/returns" },
};

export default function ReturnsPage() {
  return (
    <div className="container">
      <article className="prose-page">
        <header className="prose-page__head">
          <p className="eyebrow">Help · Returns and exchanges</p>
          <h1 className="page-title">Returns and exchanges</h1>
          <p className="lead">
            The returns policy for the new storefront has not been published by Atelier Rewear yet. This page does not invent one. The
            confirmed policy will replace the placeholders below.
          </p>
        </header>

        <div className="prose">
          <div className="prose__placeholder">
            <p>
              <strong>Returns policy summary:</strong> return window, condition the piece must be in, who pays the return courier, and how
              refunds are paid. <ConfirmTag />
            </p>
          </div>

          <h2>What is already true</h2>
          <ul>
            <li>Every piece is one of one, so an exchange can only be for another piece in the archive, subject to availability.</li>
            <li>
              Condition is graded on every listing (New, Like New, Good, Fair) and the photos show the piece as it is. Read the condition
              note and look at every photo before you buy.
            </li>
            <li>
              If something is not as described, contact us with your order reference and photos. The reporting window: <ConfirmTag />
            </li>
          </ul>

          <h2>How to start a return or exchange</h2>
          <div className="prose__placeholder">
            <p>
              The exact steps, the address for returns and the turnaround for refunds: <ConfirmTag />
            </p>
          </div>

          <h2>Sale pieces and faulty items</h2>
          <div className="prose__placeholder">
            <p>
              How the policy treats sale pieces, and what counts as a fault on a pre-loved item: <ConfirmTag />
            </p>
          </div>

          <p>
            Need an answer now? <Link href="/info/contact">Send a message</Link> or DM{" "}
            <a href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer">
              {SITE.instagramHandle}
            </a>{" "}
            before you buy.
          </p>
        </div>
      </article>
    </div>
  );
}
