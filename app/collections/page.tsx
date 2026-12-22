import type { Metadata } from "next";
import Link from "next/link";
import { CollectionFilters } from "@/components/collection-filters";
import { ProductCard } from "@/components/product-card";
import { buildFacets, listActiveProducts, queryProducts } from "@/lib/catalog";
import { CATEGORIES, SORT_OPTIONS, type SortId } from "@/lib/config";
import { getSiteUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

interface SearchParams {
  department?: string;
  category?: string;
  size?: string;
  sort?: string;
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }): Promise<Metadata> {
  const params = await searchParams;
  const parts = ["The archive"];
  if (params.department === "women" || params.department === "men") parts.push(params.department === "women" ? "Women" : "Men");
  if (params.category) parts.push(CATEGORIES.find((c) => c.id === params.category)?.label ?? "Pieces");
  const title = parts.join(" · ");
  const description = "Shop every piece in the Atelier Rewear archive: curated pre-loved designer and vintage clothing, priced in South African rand and shipped from Johannesburg.";
  return {
    title,
    description,
    alternates: { canonical: "/collections" },
    openGraph: { title: `${title} · Atelier Rewear`, description, url: "/collections" },
    robots: { index: true, follow: true },
  };
}

function parseSort(value: string | undefined): SortId {
  return SORT_OPTIONS.some((option) => option.id === value) ? (value as SortId) : "newest";
}

export default async function CollectionsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const { products } = await listActiveProducts();
  const facets = buildFacets(products);

  const department = params.department === "women" || params.department === "men" ? params.department : undefined;
  const category = facets.categories.some((c) => c.id === params.category) ? params.category : undefined;
  const size = facets.sizes.includes(params.size ?? "") ? params.size : undefined;
  const sort = parseSort(params.sort);

  const results = queryProducts(products, { department, category, size, sort });
  const categoryLabels = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label]));

  const siteUrl = await getSiteUrl();
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Atelier Rewear archive",
    numberOfItems: results.length,
    itemListElement: results
      .filter((p) => p.seoEligible)
      .map((p, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: `${siteUrl}/products/${p.slug}`,
        name: p.title,
      })),
  };

  const heading = department ? `${department === "women" ? "Women" : "Men"}'s archive` : "The archive";
  const subtitle = category
    ? `Every ${(CATEGORIES.find((c) => c.id === category)?.label ?? "piece").toLowerCase()} currently on the rail.`
    : "Every piece in the archive, newest first. Each one is unique, graded and photographed as it is.";

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList).replace(/</g, "\\u003c") }} />

      <div className="container">
        <header className="page-head">
          <p className="eyebrow">Shop · {products.length} pieces in total</p>
          <h1 className="page-title">{heading}</h1>
          <p className="lead">{subtitle}</p>
        </header>
      </div>

      <CollectionFilters facets={facets} total={results.length} categoryLabels={categoryLabels} />

      <div className="container catalog-body">
        {results.length === 0 ? (
          <div className="empty-state">
            <h2 className="empty-state__title">No pieces match those filters</h2>
            <p className="lead">Try a different size or category, or clear the filters to see the full archive.</p>
            <Link href="/collections" className="btn btn-primary">
              Clear filters
            </Link>
          </div>
        ) : (
          <div className="product-grid">
            {results.map((product, index) => (
              <ProductCard key={product.id} product={product} priority={index < 4} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
