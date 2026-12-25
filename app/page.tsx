import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { NewsletterForm } from "@/components/newsletter-form";
import { ProductCard } from "@/components/product-card";
import { ProductImage } from "@/components/product-image";
import { listActiveProducts } from "@/lib/catalog";
import { CATEGORIES, SITE } from "@/lib/config";
import { formatZAR } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { products } = await listActiveProducts();
  const newest = products;
  const feature = newest[0];
  const railRows = newest.slice(1, 4);
  const lookbook = newest.slice(4, 12);

  const prices = products.map((p) => p.priceCents);
  const lowest = prices.length ? Math.min(...prices) : 0;
  const highest = prices.length ? Math.max(...prices) : 0;
  const brands = new Set(products.map((p) => p.brand).filter(Boolean)).size;
  const grades = [...new Set(products.map((p) => p.condition))];

  const categoryCounts = CATEGORIES.map((category) => ({
    ...category,
    count: products.filter((p) => p.category === category.id).length,
  }))
    .filter((category) => category.count > 0)
    .sort((a, b) => b.count - a.count);

  const womenCount = products.filter((p) => p.department === "women").length;
  const menCount = products.filter((p) => p.department === "men").length;

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero__media">
          <ProductImage
            base="/media/products/bpdr010lkk4/01"
            alt="Rust-orange leather jacket laid out on a cream and oxblood patterned wool rug among vinyl records and a record player"
            sizes="100vw"
            widths={[480, 960]}
            priority
            hideOnError
          />
        </div>
        <div className="hero__scrim" aria-hidden="true" />
        <div className="container hero__inner">
          <div className="hero__content">
            <p className="eyebrow hero__eyebrow">Johannesburg · Pre-loved designer and vintage</p>
            <h1 id="hero-title" className="hero__title">
              Pre-loved designer, chosen <em>one piece at a time</em>.
            </h1>
            <p className="hero__text">
              ATELIER REWARE keeps a small, moving archive of designer and vintage clothing. Every piece is photographed, graded and
              sold once.
            </p>
            <div className="hero__actions">
              <Link href="/collections" className="btn btn-primary">
                Shop the archive
              </Link>
              <Link href="/info/about" className="btn btn-ghost">
                Read the brand story
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="ledger" aria-label="Archive facts">
        <div className="container">
          <div className="ledger__inner">
            <div className="ledger__item">
              <span className="ledger__value tabular">{products.length}</span>
              <span className="ledger__label">pieces in the archive today</span>
            </div>
            <div className="ledger__item">
              <span className="ledger__value tabular">
                {formatZAR(lowest)}–{formatZAR(highest)}
              </span>
              <span className="ledger__label">price range in rand</span>
            </div>
            <div className="ledger__item">
              <span className="ledger__value tabular">{brands}</span>
              <span className="ledger__label">designer and vintage labels</span>
            </div>
            <div className="ledger__item">
              <span className="ledger__value">24 hrs</span>
              <span className="ledger__label">usual dispatch shown on our Yaga shop</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="latest-title">
        <div className="container">
          <div className="section-head">
            <div className="section-head__copy">
              <p className="eyebrow">Newest first</p>
              <h2 id="latest-title" className="section-title">
                Latest from the rail
              </h2>
              <p className="section-sub">
                Fresh finds from the archive. Each listing is one of one, so the piece you see is the piece you get.
              </p>
            </div>
            <Link href="/collections" className="text-link">
              Shop all {products.length} pieces
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="rail">
            {feature ? (
              <div className="rail__feature">
                <ProductCard product={feature} priority />
              </div>
            ) : null}
            <ul className="rail__list" aria-label="More new arrivals">
              {railRows.map((product) => (
                <li key={product.id} className="rail__row">
                  <div className="rail__row-media">
                    {product.images[0] ? (
                      <ProductImage
                        base={product.images[0]}
                        alt={`${product.brand ?? ""} ${product.title}`.trim()}
                        sizes="104px"
                        widths={[480]}
                        hideOnError
                      />
                    ) : null}
                  </div>
                  <div className="rail__row-copy">
                    <p className="card__ticket">
                      <span className="card__code">{product.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{product.size ? `Size ${product.size}` : "Size to confirm"}</span>
                      <span aria-hidden="true">·</span>
                      <span>{product.condition}</span>
                    </p>
                    <h3 className="rail__row-title">
                      <Link href={`/products/${product.slug}`}>{product.title}</Link>
                    </h3>
                    <p className="muted" style={{ fontSize: 14 }}>
                      {product.brand ?? "Brand to confirm"}
                    </p>
                  </div>
                  <span className="rail__row-price">{formatZAR(product.priceCents)}</span>
                </li>
              ))}
              <li className="rail__row" style={{ gridTemplateColumns: "1fr" }}>
                <Link href="/collections?sort=price-desc" className="text-link" style={{ justifySelf: "start" }}>
                  See the highest-value pieces first
                  <span aria-hidden="true">→</span>
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="browse-title">
        <div className="container">
          <div className="section-head">
            <div className="section-head__copy">
              <p className="eyebrow">Browse by piece</p>
              <h2 id="browse-title" className="section-title">
                What is on the rail
              </h2>
            </div>
            <div className="row-wrap">
              <Link href="/collections?department=women" className="text-link">
                Women ({womenCount})
              </Link>
              <Link href="/collections?department=men" className="text-link">
                Men ({menCount})
              </Link>
            </div>
          </div>
          <div className="cat-list">
            {categoryCounts.map((category) => (
              <Link key={category.id} href={`/collections?category=${category.id}`} className="cat-row">
                <span className="cat-row__name">{category.label}</span>
                <span className="cat-row__blurb">{category.blurb}</span>
                <span className="cat-row__count">{String(category.count).padStart(2, "0")}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="care" aria-labelledby="care-title">
        <div className="container">
          <div className="care__grid">
            <div className="care__copy">
              <p className="eyebrow care__tag">Construction and care</p>
              <h2 id="care-title" className="care__title">
                Looked at closely, <em>before it reaches you</em>.
              </h2>
              <p className="care__text">
                Pre-loved clothing carries a history. Every listing in the archive is graded, photographed as it is, and described with the
                details that matter: fit, finish, labels and wear.
              </p>
              <p className="care__text">
                Every piece is washed and steamed before it is sent. Care advice is usually on the inner tag: follow the care label inside the
                garment.
              </p>
              <p className="care__text">
                Grades used on the archive: {grades.join(", ")}. Where the source listing or the garment label states a fibre or care
                instruction, it is shown on the product page exactly as written.
              </p>
              <Link href="/info/sizing" className="btn btn-ghost" style={{ justifySelf: "start", color: "var(--bone)", borderColor: "rgba(243,237,226,0.4)" }}>
                Read the sizing guide
              </Link>
            </div>

            <ul className="care-list" aria-label="How pieces are checked and described">
              <li className="care-list__item">
                <span className="care-list__key">Photos</span>
                <span className="care-list__val">
                  Shot as the piece is. Wear, discolouration and finish variation stay in the frame. <span>No retouching.</span>
                </span>
              </li>
              <li className="care-list__item">
                <span className="care-list__key">Condition</span>
                <span className="care-list__val">
                  Grade and condition note sit on every product page, straight from the listing. <span>Fair means visible wear.</span>
                </span>
              </li>
              <li className="care-list__item">
                <span className="care-list__key">Labels</span>
                <span className="care-list__val">
                  Care-label facts are quoted where they appear. Example: the Dunhill trousers are marked dry clean only, cool iron, do not
                  bleach.
                </span>
              </li>
              <li className="care-list__item">
                <span className="care-list__key">Care</span>
                <span className="care-list__val">
                  All pieces are washed and steamed before shipping. Care advice is usually on the inner tag.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="lookbook-title">
        <div className="container">
          <div className="section-head">
            <div className="section-head__copy">
              <p className="eyebrow">From the feed</p>
              <h2 id="lookbook-title" className="section-title">
                On the rail at {SITE.instagramHandle}
              </h2>
              <p className="section-sub">
                New finds are posted to Instagram first. Here is a look at what has been on the rail, shot in our Johannesburg studio.
              </p>
            </div>
            <a href={SITE.instagramUrl} className="text-link" target="_blank" rel="noopener noreferrer">
              Follow on Instagram
              <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden="true" />
            </a>
          </div>

          <ul className="lookbook" aria-label="Archive lookbook">
            {lookbook.map((product) =>
              product.images[0] ? (
                <li key={product.id}>
                  <Link href={`/products/${product.slug}`} className="lookbook__item">
                    <ProductImage
                      base={product.images[0]}
                      alt={`${product.brand ? `${product.brand} ` : ""}${product.title} from the ATELIER REWARE lookbook`}
                      sizes="(min-width: 1100px) 19vw, (min-width: 720px) 31vw, 68vw"
                      widths={[480, 960]}
                      hideOnError
                    />
                    <span className="lookbook__tag">{product.id}</span>
                  </Link>
                </li>
              ) : null,
            )}
          </ul>
        </div>
      </section>

      <section className="newsletter" aria-labelledby="newsletter-title">
        <div className="container">
          <div className="newsletter__grid">
            <div className="newsletter__copy">
              <p className="eyebrow">New arrivals</p>
              <h2 id="newsletter-title" className="section-title">
                The drop list
              </h2>
              <p className="section-sub">
                Leave your email and we will write when new pieces reach the archive. One email per drop.
              </p>
            </div>
            <NewsletterForm source="home" />
          </div>
        </div>
      </section>
    </>
  );
}
