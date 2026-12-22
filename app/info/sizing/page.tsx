import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmTag } from "@/components/confirm-tag";
import { SITE } from "@/lib/config";

export const metadata: Metadata = {
  title: "Sizing guide",
  description:
    "How sizes are listed at Atelier Rewear, how to measure a garment, and how to ask for measurements before buying a pre-loved piece.",
  alternates: { canonical: "/info/sizing" },
};

export default function SizingPage() {
  return (
    <div className="container">
      <article className="prose-page">
        <header className="prose-page__head">
          <p className="eyebrow">Help · Sizing guide</p>
          <h1 className="page-title">Sizing guide</h1>
          <p className="lead">
            Pre-loved pieces come in many size systems. Sizes here are shown exactly as they appear on the garment label or in the original
            listing, without conversion.
          </p>
        </header>

        <div className="prose">
          <h2>How sizes are listed</h2>
          <ul>
            <li>Alpha sizes: XS, S, M, L, XL, 2XL.</li>
            <li>Numeric sizes: for example 34, 42, 44 (European tailoring sizes used on the label).</li>
            <li>Bags are listed as one size; dimensions are confirmed on request.</li>
            <li>
              If no size is listed, or the listing and description disagree, the product page shows a <ConfirmTag /> warning. Ask us before
              you buy.
            </li>
          </ul>

          <h2>Size chart</h2>
          <div className="table-wrap">
            <table className="spec-table">
              <thead>
                <tr>
                  <th scope="col">Size</th>
                  <th scope="col">Chest (cm)</th>
                  <th scope="col">Waist (cm)</th>
                  <th scope="col">Hips (cm)</th>
                </tr>
              </thead>
              <tbody>
                {["XS", "S", "M", "L", "XL", "2XL"].map((size) => (
                  <tr key={size}>
                    <th scope="row">{size}</th>
                    <td>
                      <ConfirmTag />
                    </td>
                    <td>
                      <ConfirmTag />
                    </td>
                    <td>
                      <ConfirmTag />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted" style={{ fontSize: 14 }}>
            The brand&apos;s body measurements have not been published yet. Garment measurements are the more reliable check for pre-loved
            clothing, so ask for them for the exact piece you want.
          </p>

          <h2>How to measure a garment you already own</h2>
          <ul>
            <li>
              <strong>Chest:</strong> button the garment and measure flat from armpit to armpit, then double it.
            </li>
            <li>
              <strong>Length:</strong> from the highest shoulder point straight down to the hem.
            </li>
            <li>
              <strong>Waist:</strong> button the trousers and measure flat across the top of the waistband, then double it.
            </li>
            <li>
              <strong>Inseam:</strong> from the crotch seam down the inside leg to the hem.
            </li>
            <li>
              <strong>Sleeve:</strong> from the shoulder seam to the cuff, or from the centre back of the collar to the cuff.
            </li>
          </ul>
          <p>Compare those numbers with the measurements we send you for the piece you are considering.</p>

          <h2>Ask for measurements</h2>
          <p>
            Send the product code (for example AW-003) with your usual size and we will measure that piece.{" "}
            <Link href="/info/contact">Use the contact form</Link> or DM{" "}
            <a href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer">
              {SITE.instagramHandle}
            </a>
            . Response time: <ConfirmTag />
          </p>
        </div>
      </article>
    </div>
  );
}
