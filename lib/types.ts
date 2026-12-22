export type Department = "women" | "men";

export type ProductStatus = "active" | "draft" | "archived";

export interface Product {
  id: string;
  slug: string;
  title: string;
  brand: string | null;
  department: Department;
  category: string;
  priceCents: number;
  size: string | null;
  condition: string;
  conditionNote: string | null;
  colour: string[];
  trade: string | null;
  details: string[];
  /** Fields the source listings disagree on. Shown as [CONFIRM FROM IG] and kept out of structured data. */
  confirm: string[];
  confirmNote: string | null;
  listedAt: string;
  /** Base paths without width or extension, e.g. /media/products/k9g0bqh9558/01 */
  images: string[];
  status: ProductStatus;
  stock: number;
  sourceUrl: string | null;
  sourceSlug: string | null;
  sourceId: string | null;
  seoEligible: boolean;
  verifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StoreSettings {
  shippingConfirmed: boolean;
  flatShippingCents: number | null;
  freeShippingThresholdCents: number | null;
  announcement: string | null;
}

export type OrderStatus = "pending" | "paid" | "fulfilled" | "payment_failed" | "cancelled" | "expired";

export interface OrderItem {
  productId: string;
  title: string;
  slug: string;
  priceCents: number;
  quantity: number;
  size: string | null;
  image: string | null;
}

export interface Order {
  id: string;
  reference: string;
  status: OrderStatus;
  paymentProvider: string | null;
  providerReference: string | null;
  email: string;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  suburb: string | null;
  city: string;
  province: string;
  postalCode: string;
  deliveryMethod: string;
  note: string | null;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  currency: string;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
  paidAt: string | null;
}
