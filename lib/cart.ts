import type { StoreSettings } from "./types";

export interface CartLine {
  productId: string;
  slug: string;
  title: string;
  brand: string | null;
  priceCents: number;
  image: string | null;
  size: string | null;
  quantity: number;
  maxQuantity: number;
}

export interface CartTotals {
  itemCount: number;
  subtotalCents: number;
  /** null while the store has not confirmed a delivery rate. */
  shippingCents: number | null;
  /** null while delivery is unconfirmed. */
  totalCents: number | null;
  freeShippingThresholdCents: number | null;
  freeShippingRemainingCents: number | null;
  qualifiesForFreeShipping: boolean;
}

export function computeTotals(lines: CartLine[], settings: StoreSettings): CartTotals {
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const subtotalCents = lines.reduce((sum, line) => sum + line.priceCents * line.quantity, 0);
  const threshold = settings.shippingConfirmed ? settings.freeShippingThresholdCents : null;
  const chargeable = settings.shippingConfirmed && settings.flatShippingCents !== null;

  if (!chargeable || settings.flatShippingCents === null) {
    return {
      itemCount,
      subtotalCents,
      shippingCents: null,
      totalCents: null,
      freeShippingThresholdCents: threshold,
      freeShippingRemainingCents: threshold !== null ? Math.max(0, threshold - subtotalCents) : null,
      qualifiesForFreeShipping: false,
    };
  }

  const qualifies = threshold !== null && subtotalCents >= threshold;
  const shippingCents = qualifies ? 0 : settings.flatShippingCents;
  return {
    itemCount,
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
    freeShippingThresholdCents: threshold,
    freeShippingRemainingCents: threshold !== null ? Math.max(0, threshold - subtotalCents) : null,
    qualifiesForFreeShipping: qualifies,
  };
}

/** Archive pieces are one of one: the cart holds at most one unit of each product. */
export function addLine(lines: CartLine[], line: Omit<CartLine, "quantity">, requested = 1): CartLine[] {
  const existing = lines.find((item) => item.productId === line.productId);
  if (existing) {
    return lines.map((item) =>
      item.productId === line.productId
        ? { ...item, quantity: Math.min(item.maxQuantity, Math.max(1, requested)) }
        : item,
    );
  }
  return [...lines, { ...line, quantity: Math.min(line.maxQuantity, Math.max(1, requested)) }];
}

export function removeLine(lines: CartLine[], productId: string): CartLine[] {
  return lines.filter((item) => item.productId !== productId);
}

export function setLineQuantity(lines: CartLine[], productId: string, quantity: number): CartLine[] {
  return lines
    .map((item) =>
      item.productId === productId ? { ...item, quantity: Math.min(item.maxQuantity, Math.max(0, Math.floor(quantity))) } : item,
    )
    .filter((item) => item.quantity > 0);
}
