import type { StoreSettings } from "./types";

/**
 * Shipping rates and the free-delivery threshold are not published by the brand
 * yet, so they ship as unconfirmed. Checkout stays closed until an admin fills
 * them in under Admin → Settings.
 */
export const DEFAULT_SETTINGS: StoreSettings = {
  shippingConfirmed: false,
  flatShippingCents: null,
  freeShippingThresholdCents: null,
  announcement: null,
};
