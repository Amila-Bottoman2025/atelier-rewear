import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmTag } from "@/components/confirm-tag";
import { SITE } from "@/lib/config";

export const metadata: Metadata = {
  title: "About",
  description:
    "Atelier Rewear is a Johannesburg archive of curated pre-loved designer clothing, timeless classics and vintage finds, run by @clothingandcharacter.",
  alternates: { canonical: "/info/about" },
};

export default function AboutPage() {
  return (
    <div className="container">
      <article className="prose-page">
        <header className="prose-page__head">
          <p className="eyebrow">About · {SITE.city}</p>
          <h1 className="page-title">A small archive of pre-loved designer and vintage</h1>
          <p className="lead">
            Atelier Rewear keeps a short, rotating rail of designer and vintage clothing: each piece chosen by hand, photographed as it is,
            and sold once.
          </p>
        </header>

        <div className="prose">
          <h2>What we do</h2>
          <p>
            We look for pre-loved designer pieces, timeless classics and vintage finds. Every listing is one of one. When a piece is sold it
            leaves the archive, so what you see on the rail is what is available right now.
          </p>
          <p>
            Pieces are graded on condition (New, Like New, Good or Fair), photographed in our studio, and described with the details that
            matter: brand, size, fit, colours and any wear shown in the photos.
          </p>

          <h2>Who is behind it</h2>
          <p>
            Atelier Rewear is a project by <strong>{SITE.credit}</strong>, kept in {SITE.city}, South Africa. New finds are posted to{" "}
            <a href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer">
              Instagram {SITE.instagramHandle}
            </a>
            , and pieces are sold here, through our{" "}
            <a href={SITE.yagaUrl} target="_blank" rel="noopener noreferrer">
              Yaga shop
            </a>
            , or by DM.
          </p>

          <h2>How pieces are chosen</h2>
          <div className="prose__placeholder">
            <p>
              Sourcing and authentication process, founder&apos;s story, and the year the archive started: <ConfirmTag />
            </p>
            <p className="muted">
              Nothing about the brand&apos;s history is published here until it has been confirmed on {SITE.instagramHandle}.
            </p>
          </div>

          <h2>How the archive started</h2>
          <div className="prose__placeholder">
            <p>
              Founding story and early milestones: <ConfirmTag />
            </p>
          </div>

          <h2>Visit or follow</h2>
          <p>
            The full rail is online. Follow {SITE.instagramHandle} for new finds, behind-the-rail photos and first looks. There is no
            walk-in store; collection in person is not offered on the current listings.
          </p>
          <div className="row-wrap">
            <Link href="/collections" className="btn btn-primary">
              Shop the archive
            </Link>
            <a href={SITE.instagramUrl} className="btn btn-secondary" target="_blank" rel="noopener noreferrer">
              Open Instagram
            </a>
          </div>
        </div>
      </article>
    </div>
  );
}
