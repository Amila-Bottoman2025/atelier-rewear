import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCart } from "@/components/add-to-cart";
import { Gallery } from "@/components/gallery";
import { ProductCard } from "@/components/product-card";
import { getProductBySlug, listActiveProducts } from "@/lib/catalog";
import { categoryLabel, SITE } from "@/lib/config";
import { tryGetReadyDb } from "@/lib/db";
import { getSiteUrl } from "@/lib/env";
import { formatZAR } from "@/lib/money";
import { readDeliverySummary } from "@/lib/settings";
import type { Product } from "@/lib/types";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

function listedDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-ZA", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
}

function displayName(product: Product): string {
  if (!product.brand) return product.title;
  return product.title.toLowerCase().startsWith(product.brand.toLowerCase()) ? product.title : `${product.brand} ${product.title}`;
}

function hasVerifiedFit(product: Product): string | null {
  const fitLine = product.details.find((d) => /\b(fit|silhouette)\b/i.test(d));
  return fitLine ?? null;
}

function productJsonLd(product: Product, siteUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    ...(product.brand ? { brand: { "@type": "Brand", name: product.brand } } : {}),
    sku: product.id,
    description: `${product.title}. ${product.condition} condition. ${product.details.slice(0, 3).join(". ")}.`,
    image: product.images.map((base) => `${siteUrl}${base}-960.webp`),
    url: `${siteUrl}/products/${product.slug}`,
    itemCondition: product.condition === "New" ? "https://schema.org/NewCondition" : "https://schema.org/UsedCondition",
    offers: {
      "@type": "Offer",
      priceCurrency: "ZAR",
      price: (product.priceCents / 100).toFixed(2),
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
      url: `${siteUrl}/products/${product.slug}`,
      itemCondition: product.condition === "New" ? "https://schema.org/NewCondition" : "https://schema.org/UsedCondition",
      seller: { "@type": "Organization", name: SITE.name },
    },
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Piece not found" };

  const summaryBits = [
    displayName(product),
    product.size ? `, size ${product.size}` : "",
    `, ${product.condition.toLowerCase()} condition`,
    `. ${formatZAR(product.priceCents)}.`,
  ];
  const description = `${summaryBits.join("")} Curated pre-loved piece from ATELIER REWARE, Johannesburg. One of one.`;
  const image = product.images[0] ? `${product.images[0]}-960.webp` : "/media/og/og-default.jpg";
  const title = displayName(product);

  return {
    title,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      type: "website",
      title: `${title} · ATELIER REWARE`,
      description,
      url: `/products/${product.slug}`,
      images: [{ url: image, width: 960, height: 1280, alt: `${title} from ATELIER REWARE` }],
    },
    twitter: { card: "summary_large_image", title: `${title} · ATELIER REWARE`, description, images: [image] },
    // Unconfirmed listings stay out of the index until the details are checked.
    robots: product.seoEligible ? { index: true, follow: true } : { index: false, follow: true },
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const { products } = await listActiveProducts();
  const related = products
    .filter((p) => p.id !== product.id && (p.category === product.category || p.department === product.department))
    .slice(0, 4);

  const siteUrl = await getSiteUrl();
  const db = await tryGetReadyDb();
  const deliverySentence = (await readDeliverySummary(db)).sentence;
  const sizePending = product.confirm.includes("size") || (!product.size && product.category !== "bags");
  const brandPending = product.confirm.includes("brand") || !product.brand;
  const fitNote = hasVerifiedFit(product);
  const imageAlt = `${displayName(product)} by ATELIER REWARE`;

  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Collection", item: `${siteUrl}/collections` },
      { "@type": "ListItem", position: 3, name: product.title, item: `${siteUrl}/products/${product.slug}` },
    ],
  };

  return (
    <div className="container">
      {product.seoEligible ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd(product, siteUrl)).replace(/</g, "\\u003c") }} />
      ) : null}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs).replace(/</g, "\\u003c") }} />

      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href="/collections">Collection</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/collections?category=${product.category}`}>{categoryLabel(product.category)}</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page" style={{ color: "var(--ink-2)" }}>
          {product.id}
        </span>
      </nav>

      <article className="pdp">
        <Gallery key={product.id} images={product.images} altBase={imageAlt} />

        <div className="pdp-info">
          <div className="pdp-head">
            <p className="eyebrow">One of one · Listed {listedDate(product.listedAt)}</p>
            <h1 className="pdp-title">{product.title}</h1>
          </div>

          <div className="pdp-price-row">
            <span className="pdp-brand">
              {brandPending ? (
                <>
                  Brand details available on request
                </>
              ) : (
                product.brand
              )}
              {product.trade ? ` · ${product.trade}` : ""}
            </span>
            <span className="pdp-price">{formatZAR(product.priceCents)}</span>
          </div>

          <AddToCart
            product={{
              productId: product.id,
              slug: product.slug,
              title: product.title,
              brand: product.brand,
              priceCents: product.priceCents,
              size: product.size,
              sizePending,
              category: product.category,
              stock: product.stock,
              image: product.images[0] ?? null,
            }}
          />

          <dl className="tag" aria-label="Archive tag">
            <span className="tag__code">{product.id} · ATELIER REWARE archive</span>
            <div className="tag__cell">
              <dt className="tag__key">Brand</dt>
              <dd className="tag__val">{brandPending ? "To confirm" : product.brand}</dd>
            </div>
            <div className="tag__cell">
              <dt className="tag__key">Size</dt>
              <dd className="tag__val">{product.category === "bags" ? "One size" : sizePending ? "To confirm" : product.size}</dd>
            </div>
            <div className="tag__cell">
              <dt className="tag__key">Condition</dt>
              <dd className="tag__val">{product.condition}</dd>
            </div>
            <div className="tag__cell">
              <dt className="tag__key">Listed</dt>
              <dd className="tag__val">{listedDate(product.listedAt)}</dd>
            </div>
          </dl>

          {product.confirmNote ? (
            <div className="notice notice--warn" role="note">
              <strong style={{ fontWeight: 600 }}>Detail to confirm before you buy</strong>
              <span>
                {product.confirmNote}
              </span>
            </div>
          ) : null}

          <div className="pdp-details">
            <div className="pdp-block">
              <h2 className="pdp-block__title">The piece</h2>
              <ul className="detail-list">
                {product.details.map((detail) => (
                  <li key={detail}>{detail}</li>
                ))}
              </ul>
            </div>

            <div className="pdp-block">
              <h2 className="pdp-block__title">Condition</h2>
              <p>
                <strong style={{ fontWeight: 600 }}>{product.condition}.</strong>{" "}
                <span className="muted">{product.conditionNote}</span>
              </p>
              {product.colour.length > 0 ? (
                <p className="muted" style={{ fontSize: 14 }}>
                  Colour as listed: {product.colour.join(", ")}
                </p>
              ) : null}
            </div>

            <div className="pdp-block">
              <h2 className="pdp-block__title">Fit and measurements</h2>
              {fitNote ? <p>{fitNote}.</p> : null}
              <p>
                Measurements are taken flat: the garment is laid on a surface and measured, not on the body. Message us before you buy for{" "}
                {product.category === "bags" ? "the dimensions" : "chest, length and waist"}.
              </p>
              <p className="muted" style={{ fontSize: 14 }}>
                Read the{" "}
                <Link href="/info/sizing" className="link-underline">
                  sizing guide
                </Link>{" "}
                or{" "}
                <Link href="/info/contact" className="link-underline">
                  ask for measurements
                </Link>
                .
              </p>
            </div>

            <div className="pdp-block">
              <h2 className="pdp-block__title">Care</h2>
              <p>
                Washed and steamed before it is sent. Care advice is usually on the inner tag: follow the care label inside the garment.
              </p>
            </div>

            <div className="pdp-block">
              <h2 className="pdp-block__title">Delivery and returns</h2>
              <p>
                Ships from {SITE.city} through Paxi, Pudo or Pargo pickup points.{" "}
                {deliverySentence ?? "Delivery rates are available at checkout."}
              </p>
              <p className="muted" style={{ fontSize: 14 }}>
                <Link href="/info/shipping" className="link-underline">
                  Shipping details
                </Link>{" "}
                ·{" "}
                <Link href="/info/returns" className="link-underline">
                  Returns and exchanges
                </Link>
              </p>
            </div>

            <div className="pdp-block">
              <h2 className="pdp-block__title">Provenance</h2>
              <p className="muted" style={{ fontSize: 14 }}>
                Listed on the ATELIER REWARE Yaga shop, checked {listedDate(product.verifiedAt ?? product.listedAt)}.
                {product.sourceUrl ? (
                  <>
                    {" "}
                    <a href={product.sourceUrl} className="link-underline" target="_blank" rel="noopener noreferrer nofollow">
                      View the original listing
                    </a>
                  </>
                ) : null}
              </p>
            </div>
          </div>
        </div>
      </article>

      {related.length > 0 ? (
        <section className="pdp-extra" aria-labelledby="related-title">
          <div className="section-head" style={{ marginBottom: 0 }}>
            <div className="section-head__copy">
              <p className="eyebrow">Keep looking</p>
              <h2 id="related-title" className="section-title" style={{ fontSize: "clamp(1.75rem, 3vw, 2.5rem)" }}>
                More from the archive
              </h2>
            </div>
            <Link href={`/collections?category=${product.category}`} className="text-link">
              All {categoryLabel(product.category).toLowerCase()}
              <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="product-grid">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
