import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { IBM_Plex_Mono, Instrument_Sans, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { CartDrawer } from "@/components/cart-drawer";
import { CartProvider } from "@/components/cart-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SITE } from "@/lib/config";
import { getSiteUrl } from "@/lib/env";

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal"],
  variable: "--font-instrument-serif",
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument-sans",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

const HOME_TITLE = "Atelier Rewear · Pre-loved designer and vintage, Johannesburg";
const HOME_DESCRIPTION =
  "Curated pre-loved designer clothing, timeless classics and vintage finds from Johannesburg. One-of-one pieces, photographed and graded, shipped across South Africa.";

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = await getSiteUrl();
  return {
    metadataBase: new URL(siteUrl),
    title: { default: HOME_TITLE, template: "%s · Atelier Rewear" },
    description: HOME_DESCRIPTION,
    applicationName: SITE.name,
    authors: [{ name: SITE.name, url: SITE.instagramUrl }],
    creator: SITE.name,
    formatDetection: { telephone: false, address: false, email: false },
    openGraph: {
      type: "website",
      siteName: SITE.name,
      locale: "en_ZA",
      title: HOME_TITLE,
      description: HOME_DESCRIPTION,
      images: [{ url: "/media/og/og-default.jpg", width: 1200, height: 630, alt: "Rust-orange leather jacket from the Atelier Rewear archive on a patterned rug" }],
    },
    twitter: {
      card: "summary_large_image",
      title: HOME_TITLE,
      description: HOME_DESCRIPTION,
      images: ["/media/og/og-default.jpg"],
    },
    icons: {
      icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
    },
    robots: { index: true, follow: true },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f5f1e8",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const siteUrl = await getSiteUrl();
  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${siteUrl}/#organization`,
    name: SITE.name,
    alternateName: SITE.displayName,
    url: siteUrl,
    email: SITE.email,
    telephone: SITE.phones[0],
    description: "Curated pre-loved designer, timeless classics and unique vintage finds, kept in Johannesburg and shipped across South Africa.",
    address: { "@type": "PostalAddress", addressLocality: SITE.city, addressCountry: SITE.country },
    sameAs: [SITE.instagramUrl, SITE.yagaUrl],
  };

  return (
    <html lang="en-ZA" className={`${instrumentSerif.variable} ${instrumentSans.variable} ${plexMono.variable}`}>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organization).replace(/</g, "\\u003c") }}
        />
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <CartProvider>
          <SiteHeader />
          <main id="main">{children}</main>
          <SiteFooter />
          <CartDrawer />
        </CartProvider>
      </body>
    </html>
  );
}
