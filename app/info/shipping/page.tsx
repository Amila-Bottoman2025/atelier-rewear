import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/config";
import { tryGetReadyDb } from "@/lib/db";
import { readDeliverySummary } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const db = await tryGetReadyDb();
  const rateLine = (await readDeliverySummary(db)).sentence ?? "Delivery rates are set out on this page.";

  return {
    title: "Shipping and delivery",
    description: `How ATELIER REWARE ships: direct orders leave Johannesburg within 24 to 48 hours through Paxi, Pudo and Pargo pickup points across South Africa. ${rateLine} Friday 5pm is the cutoff.`,
    alternates: { canonical: "/info/shipping" },
  };
}

export default async function ShippingPage() {
  const db = await tryGetReadyDb();
  const { rate, threshold } = await readDeliverySummary(db);

  return (
    <div className="container">
      <article className="prose-page">
        <header className="prose-page__head">
          <p className="eyebrow">Help · Shipping and delivery</p>
          <h1 className="page-title">Shipping and delivery</h1>
          <p className="lead">
            Orders leave from {SITE.city} within 24 to 48 hours and travel to Paxi, Pudo or Pargo pickup points across South Africa.
          </p>
        </header>

        <div className="prose">
          <h2>Where orders ship from</h2>
          <p>{SITE.city}, South Africa. Each piece is packed by hand before it is handed to the courier.</p>

          <h2>Dispatch time</h2>
          <p>
            Direct orders ship within 24 to 48 hours. Friday 5pm is the cutoff time. Orders placed after the cutoff are packed on the next
            working day.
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
                  <td>{rate ?? "Rate available at checkout"}</td>
                </tr>
                <tr>
                  <th scope="row">Pudo locker</th>
                  <td>Offered</td>
                  <td>{rate ?? "Rate available at checkout"}</td>
                </tr>
                <tr>
                  <th scope="row">Pargo pickup point</th>
                  <td>Offered</td>
                  <td>{rate ?? "Rate available at checkout"}</td>
                </tr>
                <tr>
                  <th scope="row">Hand-to-hand collection</th>
                  <td>Not offered</td>
                  <td>—</td>
                </tr>
                <tr>
                  <th scope="row">Free-delivery threshold</th>
                  <td>—</td>
                  <td>{threshold ?? "Not offered"}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="muted" style={{ fontSize: 14 }}>
            The delivery rate is the same for Paxi, Pudo and Pargo pickup points.{" "}
            {rate
              ? threshold
                ? `Orders of ${threshold} or more get free delivery. The cart shows how much more you need to reach it.`
                : "Free delivery is not offered."
              : "The cart shows a placeholder until a delivery rate is confirmed."}
          </p>

          <h2>Pickup points and tracking</h2>
          <p>Tracking is shared through the delivery method used for your order, such as Paxi, Pudo or Pargo.</p>
          <p>Pickup-point details are shared through the delivery method used for your order.</p>

          <h2>Delivery timeframes</h2>
          <p>Direct orders are packed within 24 to 48 hours. Your courier will provide the delivery timeframe for the pickup point.</p>

          <h2>If a parcel is late or lost</h2>
          <p>If a parcel is late or lost, send us the order reference so we can help coordinate with the courier.</p>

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
