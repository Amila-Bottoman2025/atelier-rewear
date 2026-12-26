# ATELIER REWARE storefront

Online storefront for **ATELIER REWARE** (`@atelierreware`), a Johannesburg archive of curated pre-loved designer clothing, timeless classics and vintage finds.

Built with Next.js 16.4.6 (App Router) on Cloudflare Workers through Freebuff Sites, with Cloudflare D1 for products, orders, newsletter, contact messages, settings and rate limits. Next.js is pinned to 16.4.6 because the Freebuff Sites adapter for OpenNext (1.20.12) builds a Worker that crashes on Next 16.5.x (`ReferenceError: e is not defined` in the bundled load-manifest code); see `docs/VERIFICATION.md`.

- Preview: <https://atelier-rewear-d4943l-preview.freebuff.site>
- Production: <https://atelier-rewear-d4943l.freebuff.site>
- Site id: `3f6c1a52-9d4e-4b7a-a1c3-5e8d2f0b7a64` (in `site.json`)

## What is real and what still needs confirmation

Nothing in the catalog was invented. On 22 December 2026 the 28 active listings on the brand's own Yaga shop (`yaga.co.za/atelier-rewear`) were read and stored in `data/source/yaga-shop-2026-12-22.json`. `data/catalog.json` is the curated result:

| Field | Source | Status |
| --- | --- | --- |
| Product names, brands, prices (ZAR), sizes, condition grades, colours, details, categories, listed dates | Yaga shop listings for ATELIER REWARE | Verified 2026-12-22 |
| Product photos (154 locally stored photos, 2-6 per piece) | Local assets under `public/media/products/`, referenced by `data/catalog.json` | Stored locally; full parity with current Yaga listings still needs re-verification |
| Instagram bio, display name, `@clothingandcharacter` credit, Yaga shop link | instagram.com/atelierreware | Verified 2026-12-22 |
| "Usually ships in 24 hours", processing time 2 days, Paxi/Pudo/Pargo pickup enabled | Yaga shop profile and shipping settings | Verified 2026-12-22 |
| Delivery rate (R65), free delivery from R2 000, dispatch in 24–48 hours with a Friday 5pm cutoff, tracking shared through the delivery method, returns and exchange policy, care policy, flat measurement method, numeric EU/UK size note | Owner, 24 December 2026 | Published on the Shipping, Returns, Sizing and Terms pages and product pages; rate and threshold are defaults in Admin → Settings |
| Pickup-point choice after checkout, delivery timeframes, late/lost parcels, email address, response times, legal entity details | Not published by the brand | Omitted rather than shown as unfinished placeholder copy |
| Instagram follower count, founding story, founder name, testimonials | Not used | Not shown |

Six listings disagree with themselves on the Yaga shop (for example the listing size is 44 and the description says 48). Those fields are shown with a warning, the product page is `noindex`, the SKU is left out of Product JSON-LD and the sitemap, and admin flags it (`confirm`). Fix the value in Admin → Products (or in `data/catalog.json` + re-seed) to publish it as confirmed.

Titles are short, plain descriptions derived from the verified listing descriptions (Yaga has no title field). Prices follow the Yaga listing; the Instagram post for the Ralph Lauren coat showed R3,499 against R3,500 on Yaga, noted on the product page.

For manually downloaded product photos, place optimized `NN-480.webp` and `NN-960.webp` variants in the product's existing `public/media/products/<source-slug>/` folder. Run `npm run photos:local` to preview catalog changes, or add `-- --write` to update `data/catalog.json` from every local `NN-480.webp` image found there.

## Features

- **Home** (`/`): full-bleed hero with scrim, live archive facts strip, newest arrivals, category ledger, dark care/construction section, lookbook strip linking out to Instagram, newsletter form.
- **Catalog** (`/collections`): department chips, category, size, sort (newest, price, brand), shareable query-string filters, live counts, empty state.
- **Product** (`/products/[slug]`): responsive local WebP gallery, archive swing tag, size (one-of-one), stock status, fit note, care slot, delivery summary, provenance link, related pieces, per-route metadata and Product JSON-LD for confirmed SKUs only.
- **Cart**: persistent slide-over drawer (also `/cart`), localStorage cart re-priced against live stock, quantity controls capped at one per one-of-one piece, subtotal in ZAR, order note, promo-code placeholder, free-delivery meter, sold-out removal notice.
- **Checkout** (`/checkout`): server-validated South African address and delivery form, 45-minute stock hold, Paystack hosted checkout in ZAR, server-side verification on callback and webhook, `/order/[reference]` status page. Never marks an order paid in the browser.
- **Info pages**: About, Shipping & Delivery, Returns & Exchanges, Sizing Guide, Contact (rate-limited form), Privacy (POPIA), Terms of sale.
- **Admin** (`/admin`, env-gated): password sign-in, product list, create draft, edit product/price/stock/status/confirm flags, orders with “mark shipped”/“cancel”, delivery rate and threshold settings.

## Local development

```bash
cd atelier-rewear
npm install
npm run dev            # http://localhost:3000, local D1 via freebuff.wrangler.jsonc
npm run typecheck
npm run lint
npm test               # unit tests (node:test + tsx)
npm run build          # Next.js production build
```

`next dev` initialises local Cloudflare bindings with `initOpenNextCloudflareForDev` from `freebuff.wrangler.jsonc`, so the same D1 code runs locally and on Workers. On first request the app creates its tables and seeds the 28 verified products.

**Never commit `admin` credentials or keys.** For local admin and payments, copy `.dev.vars.example` to `.dev.vars` (wrangler reads it) and fill in values.

## Secrets and configuration (server-only)

| Name | Purpose | Needed for |
| --- | --- | --- |
| `ADMIN_PASSWORD` | Admin sign-in password | `/admin` (shows “Admin is locked” without it) |
| `ADMIN_SESSION_SECRET` | Signs the admin session cookie | Optional; derived from `ADMIN_PASSWORD` when empty |
| `PAYSTACK_SECRET_KEY` | Paystack South Africa secret key (`sk_test_…` or `sk_live_…`) | Online checkout |
| `SITE_URL` | Public origin for canonical URLs, sitemap, Paystack callback | Optional; defaults to the production URL |

Set them as Worker secrets in Sites → Secrets (never in code or `NEXT_PUBLIC_*`). `GET /api/health` reports booleans only (`database`, `payments`, `shipping`, `checkoutOpen`).

## Payments: Paystack South Africa

Checkout is wired end to end, and it refuses to pretend:

1. `POST /api/checkout/initialize` checks same-origin, rate limit, Zod input, readiness, reserves stock (`UPDATE … WHERE stock >= ?`), creates a pending order with reference `AW-XXXXXX`, then calls `POST https://api.paystack.co/transaction/initialize` with `currency: "ZAR"`, integer cents, the reference and `callback_url = ${SITE_URL}/checkout/callback`. The browser is redirected to Paystack's hosted page (no card data touches this site).
2. `GET /checkout/callback?reference=…` calls `GET /api.paystack.co/transaction/verify/:reference` on the server, checks `status === "success"`, `currency === "ZAR"` and `amount === order.totalCents`, then marks the order paid and redirects to `/order/AW-XXXXXX`.
3. `POST /api/payments/webhook/paystack` verifies `X-Paystack-Signature` (HMAC-SHA512 of the raw body with the secret key), then re-verifies the transaction with Paystack before marking paid. `charge.failed` releases the stock.
4. Pending orders expire after 45 minutes; stale holds are released lazily on the next catalog read or checkout attempt.

**If `PAYSTACK_SECRET_KEY` is missing or delivery rates are not confirmed in Admin → Settings, checkout shows “Online payment is not open yet”, lists what is missing, charges nothing and points shoppers to Instagram DM / Yaga.** The same applies on first deploy of this repository: no keys were provided, so online payment is paused until the owner adds them.

Paystack setup: create a South African Paystack account, copy the secret key (`sk_test_…` first) into the site secret `PAYSTACK_SECRET_KEY`, add the webhook URL `https://<your-domain>/api/payments/webhook/paystack` in the Paystack dashboard, confirm the delivery rate and tick “confirmed” in Admin → Settings, then run a test payment. Note: the webhook uses Paystack's legacy `X-Paystack-Signature` header; if Paystack retires it for the account, switch to the signed `Paystack-Signature` header format in `lib/payments/paystack.ts` (server-side `verifyTransaction` still re-checks every event).

The runtime (Cloudflare Workers + D1 + Web Crypto) handles HMAC and webhooks securely, so an external redirect-only integration was not needed.

## Security

- Server-side Zod validation on every form and API route (`lib/validation.ts`).
- Same-origin check (`Origin`/`Referer` against request origin) on all mutating routes except the signed Paystack webhook.
- D1-backed fixed-window rate limits, keyed by a SHA-256 hash of the client IP: newsletter 5/10 min, contact 3/15 min, checkout 10/10 min, admin login 5/15 min.
- Honeypot fields on newsletter and contact forms.
- Admin session: HMAC-SHA256 signed, HttpOnly + Secure + SameSite=Strict cookie, 8-hour expiry, constant-time comparisons, password compared by SHA-256 digest.
- Webhook signature verification plus server-side transaction re-verification and amount/currency matching.
- Security headers on every route (`next.config.ts`): CSP (`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `form-action 'self'`; the only external script source is Cloudflare's Web Analytics beacon that the freebuff.site edge injects), HSTS, `X-Frame-Options: DENY`, `nosniff`, Referrer-Policy, Permissions-Policy, COOP.
- No secrets in client bundles: only server modules read env vars; the client receives booleans and public settings.
- Known limitation: the CSP allows `'unsafe-inline'` for scripts and styles because Next.js hydration and inline JSON-LD need it. There are no third-party scripts, frames or remote images; all media is same-origin.
- Personal data: no raw IPs stored (hashed only), admin and checkout pages are `noindex`, order lookup requires the random 6-character reference.

## SEO

- Per-route metadata, canonical URLs, OpenGraph and Twitter cards, generated OG image, sitemap (`/sitemap.xml`), robots (`/robots.txt`, disallows admin/checkout/order/cart/api).
- Organization JSON-LD with verified facts only (name, alternate name, Johannesburg, Instagram, Yaga).
- Product JSON-LD and sitemap entries only for SKUs without unconfirmed fields (`seoEligible`); breadcrumbs on product pages.
- Unverified placeholders never appear in metadata, JSON-LD, sitemap or structured data.

## Media pipeline

- Source photography is kept in `media-source/<source-slug>/` (gitignored, outside `public/`, so it is never served). Name photos in display order as `01.jpg`, `02.jpg`, and so on.
- To publish local product photos, run `node scripts/optimize-media.mjs`, then `node scripts/prune-media.mjs`, then `npm run photos:local -- --write`. This generates optimized variants under `public/media/products/<source-slug>/` and syncs every numbered `NN-480.webp` into `data/catalog.json`; the product detail gallery renders the full list. Product cards show the cover and one alternate on hover.
- `components/product-image.tsx` renders `<picture>` with AVIF, WebP srcset, `sizes`, intrinsic dimensions and descriptive alt text.

## Verification status

See [`docs/VERIFICATION.md`](docs/VERIFICATION.md) for commands run and results, including what could not be tested (live Paystack payment, real webhook delivery, production deploy).

## Design direction (unslop)

Anti-slop pass follows `unslop` by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0, and the guardrails in `everything-claude-code-main`. Direction, palette and pass notes are in [`docs/DESIGN.md`](docs/DESIGN.md).
