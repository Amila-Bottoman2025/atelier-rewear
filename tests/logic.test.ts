import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { addLine, computeTotals, removeLine, setLineQuantity, type CartLine } from "../lib/cart";
import { buildFacets, queryProducts } from "../lib/catalog";
import { formatZAR, parseRandToCents } from "../lib/money";
import { generateReference } from "../lib/orders";
import { signPaystackBody, verifyPaystackSignature } from "../lib/payments/paystack";
import { constantTimeEqual, createAdminSession, hashIp, verifyAdminPassword, verifyAdminSession } from "../lib/security";
import { seedProducts, shouldRefreshSeedImageList } from "../lib/seed";
import {
  applyLegacyDeliveryMigration,
  DEFAULT_SETTINGS,
  deliverySummary,
  isLegacyDeliverySettings,
  settingsSchema,
} from "../lib/settings";
import type { StoreSettings } from "../lib/types";
import { checkoutSchema, newsletterSchema } from "../lib/validation";

const UNCONFIRMED: StoreSettings = { shippingConfirmed: false, flatShippingCents: null, freeShippingThresholdCents: null, announcement: null };
const CONFIRMED: StoreSettings = { shippingConfirmed: true, flatShippingCents: 7500, freeShippingThresholdCents: 150000, announcement: null };

function line(overrides: Partial<CartLine> = {}): CartLine {
  return {
    productId: "AW-001",
    slug: "desigual-face-knit-sweater",
    title: "Desigual face-knit sweater",
    brand: "Desigual",
    priceCents: 89900,
    image: "/media/products/7sg3ttqactk/01",
    size: "XL",
    quantity: 1,
    maxQuantity: 1,
    ...overrides,
  };
}

test("formatZAR uses South African rand formatting", () => {
  assert.equal(formatZAR(129900), "R 1 299");
  assert.equal(formatZAR(129950), "R 1 299,50");
  assert.equal(formatZAR(65000), "R 650");
  assert.equal(formatZAR(500000), "R 5 000");
  assert.equal(formatZAR(0), "R 0");
  assert.equal(formatZAR(105), "R 1,05");
});

test("parseRandToCents accepts common rand inputs and rejects junk", () => {
  assert.equal(parseRandToCents("1299"), 129900);
  assert.equal(parseRandToCents("R 1 299,50"), 129950);
  assert.equal(parseRandToCents("1299.5"), 129950);
  assert.equal(parseRandToCents("12.345"), null);
  assert.equal(parseRandToCents("abc"), null);
  assert.equal(parseRandToCents("-50"), null);
});

test("computeTotals keeps delivery unconfirmed until settings are confirmed", () => {
  const totals = computeTotals([line()], UNCONFIRMED);
  assert.equal(totals.subtotalCents, 89900);
  assert.equal(totals.shippingCents, null);
  assert.equal(totals.totalCents, null);
  assert.equal(totals.freeShippingThresholdCents, null);
  assert.equal(totals.freeShippingRemainingCents, null);
});

test("computeTotals applies flat delivery and the free-delivery threshold", () => {
  const under = computeTotals([line({ priceCents: 89900 })], CONFIRMED);
  assert.equal(under.shippingCents, 7500);
  assert.equal(under.totalCents, 97400);
  assert.equal(under.freeShippingRemainingCents, 60100);
  assert.equal(under.qualifiesForFreeShipping, false);

  const over = computeTotals([line({ priceCents: 160000 })], CONFIRMED);
  assert.equal(over.shippingCents, 0);
  assert.equal(over.totalCents, 160000);
  assert.equal(over.qualifiesForFreeShipping, true);
  assert.equal(over.freeShippingRemainingCents, 0);
});

test("deliverySummary builds copy from confirmed settings only", () => {
  assert.deepEqual(deliverySummary(UNCONFIRMED), { rate: null, threshold: null, sentence: null });
  assert.deepEqual(deliverySummary(CONFIRMED), {
    rate: "R 75",
    threshold: "R 1 500",
    sentence: "Delivery is R 75, and orders of R 1 500 or more get free delivery.",
  });
  assert.equal(deliverySummary({ ...CONFIRMED, freeShippingThresholdCents: null }).sentence, "Delivery is R 75.");
  assert.equal(deliverySummary(DEFAULT_SETTINGS).sentence, "Delivery is R 65, and orders of R 2 000 or more get free delivery.");
});

test("legacy delivery migration only upgrades the exact legacy state", () => {
  const legacy = { ...UNCONFIRMED, announcement: "Collection notice" };
  assert.equal(isLegacyDeliverySettings(legacy), true);
  assert.deepEqual(applyLegacyDeliveryMigration(legacy), {
    ...DEFAULT_SETTINGS,
    announcement: "Collection notice",
  });

  const paused = { ...UNCONFIRMED, announcement: "Checkout paused" };
  assert.equal(isLegacyDeliverySettings(paused), true);

  const customPause = {
    shippingConfirmed: false,
    flatShippingCents: 6500,
    freeShippingThresholdCents: 200000,
    announcement: "Later admin pause",
  };
  assert.equal(isLegacyDeliverySettings(customPause), false);
  assert.equal(applyLegacyDeliveryMigration(customPause), customPause);
});

test("cart helpers keep one-of-one quantities at one", () => {
  const start: CartLine[] = [];
  const added = addLine(start, line(), 1);
  assert.equal(added.length, 1);
  assert.equal(added[0].quantity, 1);

  const again = addLine(added, line({ brand: "Changed" }), 5);
  assert.equal(again[0].quantity, 1);
  assert.equal(again[0].brand, "Desigual");

  const bumped = setLineQuantity(added, "AW-001", 3);
  assert.equal(bumped[0].quantity, 1);

  const cleared = setLineQuantity(added, "AW-001", 0);
  assert.equal(cleared.length, 0);

  assert.equal(removeLine(added, "AW-001").length, 0);
  assert.equal(removeLine(added, "AW-999").length, 1);
});

test("Paystack signature verification matches HMAC-SHA512 of the raw body", async () => {
  const secret = "sk_test_example_secret_key";
  const body = JSON.stringify({ event: "charge.success", data: { reference: "AW-ABC234" } });
  const expected = createHmac("sha512", secret).update(body).digest("hex");
  assert.equal(await signPaystackBody(body, secret), expected);
  assert.equal(await verifyPaystackSignature(body, expected, secret), true);
  assert.equal(await verifyPaystackSignature(body, expected.toUpperCase(), secret), true);
  assert.equal(await verifyPaystackSignature(body, "deadbeef", secret), false);
  assert.equal(await verifyPaystackSignature(body, null, secret), false);
  assert.equal(await verifyPaystackSignature(`${body} `, expected, secret), false);
});

test("validation rejects bad checkout input and accepts a valid South African order", () => {
  const base = {
    fullName: "Naledi Mokoena",
    email: "Naledi@Example.co.za",
    phone: "082 123 4567",
    addressLine1: "12 Juta Street",
    addressLine2: "",
    suburb: "Braamfontein",
    city: "Johannesburg",
    province: "Gauteng",
    postalCode: "2001",
    deliveryMethod: "paxi",
    note: "",
    items: [{ productId: "AW-003", quantity: 1 }],
    agree: true,
  };
  const ok = checkoutSchema.safeParse(base);
  assert.equal(ok.success, true);
  if (ok.success) {
    assert.equal(ok.data.email, "naledi@example.co.za");
    assert.equal(ok.data.phone, "0821234567");
  }

  assert.equal(checkoutSchema.safeParse({ ...base, phone: "12345" }).success, false);
  assert.equal(checkoutSchema.safeParse({ ...base, postalCode: "20" }).success, false);
  assert.equal(checkoutSchema.safeParse({ ...base, province: "Mars" }).success, false);
  assert.equal(checkoutSchema.safeParse({ ...base, items: [{ productId: "AW-003", quantity: 2 }] }).success, false);
  assert.equal(checkoutSchema.safeParse({ ...base, agree: false }).success, false);
  assert.equal(checkoutSchema.safeParse({ ...base, email: "not-an-email" }).success, false);
});

test("newsletter validation normalises the email and refuses honeypot content", () => {
  const ok = newsletterSchema.safeParse({ email: "  Reader@Example.co.za ", source: "home", consent: true });
  assert.equal(ok.success, true);
  if (ok.success) assert.equal(ok.data.email, "reader@example.co.za");
  assert.equal(newsletterSchema.safeParse({ email: "reader@example.co.za", consent: false }).success, false);
  assert.equal(newsletterSchema.safeParse({ email: "nope", consent: true }).success, false);
  assert.equal(newsletterSchema.safeParse({ email: "a@b.co", consent: true, company: "spam" }).success, false);
});

test("settings schema rejects invalid shipping values", () => {
  assert.equal(settingsSchema.safeParse(CONFIRMED).success, true);
  assert.equal(settingsSchema.safeParse({ ...CONFIRMED, flatShippingCents: -1 }).success, false);
  assert.equal(settingsSchema.safeParse({ ...UNCONFIRMED, shippingConfirmed: "yes" }).success, false);
});

test("order references are well formed", () => {
  for (let i = 0; i < 25; i++) {
    const reference = generateReference();
    assert.match(reference, /^AW-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/);
  }
});

test("seed catalog holds verified one-of-one products with clean data", () => {
  const products = seedProducts();
  assert.ok(products.length >= 29);
  assert.equal(new Set(products.map((p) => p.slug)).size, products.length);
  assert.equal(new Set(products.map((p) => p.id)).size, products.length);
  for (const product of products) {
    assert.ok(product.priceCents >= 65000, `${product.id} price`);
    assert.equal(product.stock, 1);
    assert.ok(product.images.length >= 1);
    assert.ok(product.title.length > 3);
    assert.equal(product.seoEligible, product.confirm.length === 0);
  }
  const lowest = Math.min(...products.map((p) => p.priceCents));
  const highest = Math.max(...products.map((p) => p.priceCents));
  assert.equal(lowest, 65000);
  assert.equal(highest, 500000);
});

test("seed photo migration only extends unchanged catalog image prefixes", () => {
  const seeded = ["/media/products/example/01", "/media/products/example/02", "/media/products/example/03"];
  assert.equal(shouldRefreshSeedImageList(seeded.slice(0, 2), seeded), true);
  assert.equal(shouldRefreshSeedImageList(seeded, seeded), false);
  assert.equal(shouldRefreshSeedImageList([seeded[0], "/media/custom/photo"], seeded), false);
  assert.equal(shouldRefreshSeedImageList([], seeded), false);
});

test("catalog IDs and slugs are unique and every configured photo exists locally", () => {
  const products = seedProducts();
  assert.equal(new Set(products.map((product) => product.id)).size, products.length);
  assert.equal(new Set(products.map((product) => product.slug)).size, products.length);

  for (const product of products) {
    assert.ok(product.images.length >= 1, `${product.id} needs at least one photo`);
    for (const base of product.images) {
      const relative = base.replace(/^\/media\//, "media/");
      for (const width of [480, 960]) {
        const file = path.join(process.cwd(), "public", `${relative}-${width}.webp`);
        assert.equal(existsSync(file), true, `${product.slug} missing ${base}-${width}.webp`);
      }
    }
  }
});

test("rendered UI contains no confirmation or body size chart placeholders", () => {
  const uiFiles = [
    "app",
    "components",
  ];
  const extensions = new Set([".ts", ".tsx"]);

  function inspect(directory: string) {
    for (const entry of readdirSync(directory)) {
      const full = path.join(directory, entry);
      if (statSync(full).isDirectory()) inspect(full);
      else if (extensions.has(path.extname(full))) {
        const source = readFileSync(full, "utf8");
        assert.equal(source.includes("CONFIRM FROM IG"), false, `${full} contains a confirmation placeholder`);
        assert.equal(/body[- ]?(measurement )?size chart/i.test(source), false, `${full} contains a body size chart`);
      }
    }
  }

  for (const directory of uiFiles) inspect(directory);
});

test("catalog filtering and sorting work on the real catalog", () => {
  const products = seedProducts();
  const men = queryProducts(products, { department: "men" });
  assert.ok(men.length > 0);
  assert.ok(men.every((p) => p.department === "men"));

  const bags = queryProducts(products, { category: "bags" });
  assert.equal(bags.length, 4);

  const cheapFirst = queryProducts(products, { sort: "price-asc" });
  for (let i = 1; i < cheapFirst.length; i++) {
    assert.ok(cheapFirst[i - 1].priceCents <= cheapFirst[i].priceCents);
  }

  const expensiveFirst = queryProducts(products, { sort: "price-desc" });
  assert.equal(expensiveFirst[0].priceCents, 500000);

  const newest = queryProducts(products, { sort: "newest" });
  for (let i = 1; i < newest.length; i++) {
    assert.ok(newest[i - 1].id.localeCompare(newest[i].id, undefined, { numeric: true }) <= 0);
  }

  const byBrand = queryProducts(products, { sort: "brand" });
  assert.equal(byBrand[0].brand, "Balmain");

  const facets = buildFacets(products);
  assert.equal(facets.departments.reduce((sum, d) => sum + d.count, 0), products.length);
  assert.equal(facets.categories.reduce((sum, c) => sum + c.count, 0), products.length);
  assert.ok(facets.sizes.includes("XL"));

  const none = queryProducts(products, { department: "women", category: "trousers", size: "XXXL" });
  assert.equal(none.length, 0);
});

test("security helpers hash IPs deterministically and compare in constant time", async () => {
  const a = await hashIp("102.65.1.1");
  const b = await hashIp("102.65.1.1");
  const c = await hashIp("102.65.1.2");
  assert.equal(a, b);
  assert.notEqual(a, c);
  assert.equal(a.length, 24);
  assert.equal(constantTimeEqual("abc", "abc"), true);
  assert.equal(constantTimeEqual("abc", "abd"), false);
  assert.equal(constantTimeEqual("abc", "abcd"), false);
});

test("admin sessions are signed, verified and tamper proof", async () => {
  const previous = process.env.ADMIN_PASSWORD;
  process.env.ADMIN_PASSWORD = "correct horse battery staple";
  try {
    assert.equal(await verifyAdminPassword("correct horse battery staple"), true);
    assert.equal(await verifyAdminPassword("wrong password"), false);

    const token = await createAdminSession();
    assert.ok(token);
    assert.equal(await verifyAdminSession(token), true);
    assert.equal(await verifyAdminSession(`${token}x`), false);
    assert.equal(await verifyAdminSession(token!.replace("v1.", "v2.")), false);
    assert.equal(await verifyAdminSession(undefined), false);
    assert.equal(await verifyAdminSession("v1.9999999999.fake.sig"), false);
  } finally {
    if (previous === undefined) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = previous;
  }
});
