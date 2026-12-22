/**
 * South African rand formatting. Whole rand values drop the cents
 * ("R 1 299"); values with cents keep a comma decimal ("R 1 299,50").
 * Deterministic on purpose: the same output on the server and in the browser.
 */
export function formatZAR(cents: number): string {
  if (!Number.isFinite(cents)) return "R 0";
  const negative = cents < 0;
  const abs = Math.round(Math.abs(cents));
  const rand = Math.floor(abs / 100);
  const remainder = abs % 100;
  const grouped = String(rand).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const fraction = remainder === 0 ? "" : `,${String(remainder).padStart(2, "0")}`;
  return `${negative ? "-" : ""}R ${grouped}${fraction}`;
}

/** Parses a rand amount typed by an admin ("1299", "1 299,50", "1299.50") into cents. */
export function parseRandToCents(input: string): number | null {
  const cleaned = input.trim().replace(/\s/g, "").replace(/^R/i, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  if (!Number.isFinite(value)) return null;
  return Math.round(value * 100);
}
