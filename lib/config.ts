export const SITE = {
  name: "Atelier Rewear",
  displayName: "Ateliér Rewear",
  tagline: "Curated pre-loved designer and vintage, from Johannesburg",
  instagramHandle: "@atelierreware",
  instagramUrl: "https://www.instagram.com/atelierreware/",
  yagaUrl: "https://www.yaga.co.za/atelier-rewear",
  credit: "@clothingandcharacter",
  email: "clothingandcharacter@gmail.com",
  phones: ["063 351 2812", "081 822 3662"],
  city: "Johannesburg",
  region: "Gauteng",
  country: "ZA",
  currency: "ZAR",
  locale: "en-ZA",
  defaultSiteUrl: "https://atelier-rewear-d4943l.freebuff.site",
} as const;

export interface CategoryDef {
  id: string;
  label: string;
  blurb: string;
}

export const CATEGORIES: CategoryDef[] = [
  { id: "tshirts", label: "T-shirts", blurb: "Graphic tees and everyday cotton" },
  { id: "polos", label: "Polo shirts", blurb: "Collared, crests and embroidered logos" },
  { id: "shirts", label: "Shirts", blurb: "Button-front and long-sleeve shirts" },
  { id: "knitwear", label: "Knitwear", blurb: "Sweaters and sweatshirts" },
  { id: "trousers", label: "Trousers", blurb: "Tailored and pleated" },
  { id: "outerwear", label: "Outerwear", blurb: "Coats and jackets" },
  { id: "blazers", label: "Blazers", blurb: "Structured tailoring" },
  { id: "jackets", label: "Jackets", blurb: "Cropped and statement jackets" },
  { id: "bags", label: "Bags", blurb: "Shoulder bags, satchels and messengers" },
];

export function categoryLabel(id: string): string {
  return CATEGORIES.find((c) => c.id === id)?.label ?? id;
}

export const DEPARTMENTS: { id: "women" | "men"; label: string }[] = [
  { id: "women", label: "Women" },
  { id: "men", label: "Men" },
];

export const SORT_OPTIONS = [
  { id: "newest", label: "Newest first" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
  { id: "brand", label: "Brand A to Z" },
] as const;

export type SortId = (typeof SORT_OPTIONS)[number]["id"];

export const SA_PROVINCES = [
  "Gauteng",
  "Western Cape",
  "KwaZulu-Natal",
  "Eastern Cape",
  "Free State",
  "Limpopo",
  "Mpumalanga",
  "North West",
  "Northern Cape",
] as const;

export const DELIVERY_METHODS = [
  { id: "paxi", label: "Paxi pickup point" },
  { id: "pudo", label: "Pudo locker" },
  { id: "pargo", label: "Pargo pickup point" },
] as const;

export function deliveryLabel(id: string): string {
  return DELIVERY_METHODS.find((m) => m.id === id)?.label ?? id;
}

/**
 * Clean stand-in for details the public listings do not state yet.
 * Never shown to search engines or put in structured data.
 */
export const CONFIRM_LABEL = "[CONFIRM FROM IG]";

export const INFO_PAGES = [
  { href: "/info/about", label: "About" },
  { href: "/info/shipping", label: "Shipping" },
  { href: "/info/returns", label: "Returns" },
  { href: "/info/sizing", label: "Sizing" },
  { href: "/info/contact", label: "Contact" },
];
