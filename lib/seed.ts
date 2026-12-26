import catalog from "@/data/catalog.json";
import type { Product } from "./types";

interface SeedInput {
  id: string;
  sourceId: string | null;
  sourceSlug: string | null;
  sourceUrl: string | null;
  slug: string;
  title: string;
  brand: string | null;
  department: string;
  category: string;
  priceCents: number;
  size: string | null;
  condition: string;
  conditionNote: string | null;
  colour: string[];
  trade: string | null;
  details: string[];
  confirm: string[];
  confirmNote: string | null;
  listedAt: string;
  images: string[];
  seoEligible: boolean;
  verifiedAt: string | null;
}

/** Verified products from the ATELIER REWARE Yaga shop, snapshot 2026-12-22. */
export function seedProducts(): Product[] {
  const now = "2026-12-22T00:00:00.000Z";
  return (catalog as unknown as SeedInput[]).map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    brand: p.brand,
    department: p.department === "women" ? "women" : "men",
    category: p.category,
    priceCents: p.priceCents,
    size: p.size,
    condition: p.condition,
    conditionNote: p.conditionNote,
    colour: p.colour ?? [],
    trade: p.trade,
    details: p.details ?? [],
    confirm: p.confirm ?? [],
    confirmNote: p.confirmNote,
    listedAt: p.listedAt,
    images: p.images ?? [],
    status: "active",
    stock: 1,
    sourceUrl: p.sourceUrl,
    sourceSlug: p.sourceSlug,
    sourceId: p.sourceId,
    seoEligible: p.seoEligible,
    verifiedAt: p.verifiedAt,
    createdAt: now,
    updatedAt: now,
  }));
}

export function shouldRefreshSeedImageList(currentImages: string[], seededImages: string[]): boolean {
  return (
    currentImages.length > 0 &&
    currentImages.length < seededImages.length &&
    currentImages.every((image, index) => image === seededImages[index])
  );
}
