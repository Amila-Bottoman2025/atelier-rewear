import type { MetadataRoute } from "next";
import { listActiveProducts } from "@/lib/catalog";
import { INFO_PAGES } from "@/lib/config";
import { getSiteUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = await getSiteUrl();
  const { products } = await listActiveProducts();

  const staticEntries: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, changeFrequency: "daily", priority: 1 },
    { url: `${siteUrl}/collections`, changeFrequency: "daily", priority: 0.9 },
    ...INFO_PAGES.map((page) => ({ url: `${siteUrl}${page.href}`, changeFrequency: "monthly" as const, priority: 0.4 })),
    { url: `${siteUrl}/info/privacy`, changeFrequency: "yearly" as const, priority: 0.2 },
    { url: `${siteUrl}/info/terms`, changeFrequency: "yearly" as const, priority: 0.2 },
    { url: `${siteUrl}/info/cookies`, changeFrequency: "yearly" as const, priority: 0.2 },
  ];

  // Only confirmed SKUs are listed in the sitemap. Unconfirmed listings are noindex until checked.
  const productEntries: MetadataRoute.Sitemap = products
    .filter((product) => product.seoEligible)
    .map((product) => ({
      url: `${siteUrl}/products/${product.slug}`,
      lastModified: new Date(product.updatedAt),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    }));

  return [...staticEntries, ...productEntries];
}
