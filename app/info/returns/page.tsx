import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/config";

export const metadata: Metadata = {
  title: "Returns and exchanges",
  description:
    "ATELIER REWARE returns and exchanges: no returns, exchanges within 2 days of receiving the item, final sale on sale pieces and bags, and returns for faults that are ours.",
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
            We do not accept returns. You can exchange a piece within 2 days of receiving it, and you cover the return courier. Sale pieces
            and bags are final sale.
          </p>
        </header>

        <div className="prose">
          <h2>The policy at a glance</h2>
          <ul>
            <li>
              <strong>Returns:</strong> not accepted. Change of mind is covered by exchange only.
            </li>
            <li>
              <strong>Exchanges:</strong> allowed within 2 days of the day you receive the item.
            </li>
            <li>
              <strong>Return courier:</strong> you pay for the courier that sends the piece back to us.
            </li>
            <li>
              <strong>Final sale:</strong> all sale items and bags are final sale. They cannot be returned or exchanged.
            </li>
            <li>
              <strong>Faults:</strong> if a piece arrives defective or not as described, and the fault is ours, we can do a return when you
              send proof of the fault.
            </li>
          </ul>

          <h2>How to start an exchange</h2>
          <p>
            Every piece is one of one, so an exchange is for another piece in the archive, subject to availability.
          </p>
          <ol>
            <li>
              Message us within 2 days of receiving the item, with your order reference and the piece you want instead. Use the{" "}
              <Link href="/info/contact">contact form</Link> or DM{" "}
              <a href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer">
                {SITE.instagramHandle}
              </a>
              .
            </li>
            <li>We confirm that the piece you want is still available and share the return details with you.</li>
            <li>Send the piece back by courier at your own cost.</li>
            <li>When we receive the piece, we send the replacement.</li>
          </ol>

          <h2>Sale pieces and bags</h2>
          <p>All sale items and bags are final sale. They cannot be returned or exchanged.</p>

          <h2>Faulty items and your consumer rights</h2>
          <p>
            Pre-loved pieces carry a history. Condition is graded on every listing (New, Like New, Good, Fair) and the photos show the piece
            as it is, so wear shown in the photos is not a fault. Read the condition note and look at every photo before you buy.
          </p>
          <p>
            If a piece arrives defective or not as described, and the fault is ours, we can do a return. Send your order reference and photos
            that show the fault through the <Link href="/info/contact">contact form</Link> or DM{" "}
            <a href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer">
              {SITE.instagramHandle}
            </a>{" "}
            and we will arrange the return with you.
          </p>
          <p>
            Nothing on this page limits your rights under the Consumer Protection Act 68 of 2008 (CPA) or the Electronic Communications and
            Transactions Act 25 of 2002 (ECTA). Those rights apply where a piece is defective or not as described.
          </p>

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
