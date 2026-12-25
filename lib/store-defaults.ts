import type { StoreSettings } from "./types";

/**
 * Delivery is R65 flat, and clothing orders of R2 000 or more get free
 * delivery (confirmed by the owner, Dec 2026). Admins can still change these
 * under Admin → Settings.
 */
export const DEFAULT_SETTINGS: StoreSettings = {
  shippingConfirmed: true,
  flatShippingCents: 6500,
  freeShippingThresholdCents: 200000,
  announcement: null,
};
