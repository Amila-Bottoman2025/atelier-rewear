import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmTag } from "@/components/confirm-tag";
import { SITE } from "@/lib/config";

export const metadata: Metadata = {
  title: "Shipping and delivery",
  description:
    "How Atelier Rewear ships: dispatch from Johannesburg through Paxi, Pudo and Pargo pickup points across South Africa. Rates and thresholds to be confirmed.",
  alternates: { canonical: "/info/shipping" },
};

export default function ShippingPage() {
  return (
    <div className="container">
      <article className="prose-page">
        <header className="prose-page__head">
          <p className="eyebrow">Help · Shipping and delivery</p>
          <h1 className="page-title">Shipping and delivery</h1>
          <p className="lead">
            Orders leave from {SITE.city} and travel to Paxi, Pudo or Pargo pickup points across South Africa. Delivery rates and the
            free-delivery threshold still need to be confirmed from Instagram, so they are shown as placeholders until then.
          </p>
        </header>

        <div className="prose">
          <h2>Where orders ship from</h2>
          <p>{SITE.city}, South Africa. Each piece is packed by hand before it is handed to the courier.</p>

          <h2>Dispatch time</h2>
          <p>
            Our Yaga shop shows a usual dispatch of within 24 hours, with an order processing time of 2 days. Current turnaround for orders
            placed here: <ConfirmTag />
          </p>

          <h2>Delivery methods and rates</h2>
          <div className="table-wrap">
            <table className="spec-table">
              <thead>
                <tr>
                  <th scope="col">Method</th>
                  <th scope="col">Shown on our Yaga shop</th>
                  <th scope="col">Rate</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Paxi pickup point</th>
                  <td>Offered</td>
                  <td>
                    <ConfirmTag />
                  </td>
                </tr>
                <tr>
                  <th scope="row">Pudo locker</th>
                  <td>Offered</td>
                  <td>
                    <ConfirmTag />
                  </td>
                </tr>
                <tr>
                  <th scope="row">Pargo pickup point</th>
                  <td>Offered</td>
                  <td>
                    <ConfirmTag />
                  </td>
                </tr>
                <tr>
                  <th scope="row">Hand-to-hand collection</th>
                  <td>Not offered</td>
                  <td>—</td>
                </tr>
                <tr>
                  <th scope="row">Free-delivery threshold</th>
                  <td>—</td>
                  <td>
                    <ConfirmTag />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="muted" style={{ fontSize: 14 }}>
            The cart shows a free-delivery meter as soon as a threshold is confirmed. Until then it shows a placeholder instead of a made-up
            number.
          </p>

          <h2>Pickup points and tracking</h2>
          <div className="prose__placeholder">
            <p>
              How the pickup point is chosen after checkout, and how tracking is shared: <ConfirmTag />
            </p>
          </div>

          <h2>Delivery timeframes</h2>
          <div className="prose__placeholder">
            <p>
              Typical delivery time by region (Gauteng, coastal provinces, outlying areas): <ConfirmTag />
            </p>
          </div>

          <h2>If a parcel is late or lost</h2>
          <div className="prose__placeholder">
            <p>
              Late or lost parcel process, cut-off dates for claims and who carries the courier&apos;s risk: <ConfirmTag />
            </p>
          </div>

          <p>
            Questions about a delivery? <Link href="/info/contact">Send a message</Link> with your order reference or DM{" "}
            <a href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer">
              {SITE.instagramHandle}
            </a>
            .
          </p>
        </div>
      </article>
    </div>
  );
}
