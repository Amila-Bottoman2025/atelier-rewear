# Verification log

Date: 22 December 2026. Machine: Windows, Node 24.18.0, Git Bash. Preview: <https://atelier-rewear-d4943l-preview.freebuff.site>.

## Checks that passed

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `npx tsc --noEmit` | exit 0 |
| Lint | `npx eslint .` | exit 0 |
| Unit tests | `npx tsx --test tests/logic.test.ts` | 14 passed, 0 failed |
| Production build | `next build` (through `sites_setup prepare_next`, Next 16.4.6 + adapter 1.20.12) | exit 0 |
| Worker run locally | `wrangler dev` with the bundled worker and local D1/R2/ASSETS | `/api/health` 200, `/`, `/collections`, `/products/[slug]` 200 |
| Worker run on Cloudflare | preview deploy `aw-preview-20261222-02`, `sites inspect` shows `published: true`, D1 `DB` attached | all routes 200, media 200 |

Unit tests cover: ZAR formatting and parsing, cart totals with unconfirmed and confirmed delivery, one-of-one quantity caps, Paystack HMAC-SHA512 signature, checkout and newsletter validation, settings validation, order reference format, the 28-product seed catalog, catalog filter/sort/facets, IP hashing and constant-time compare, admin session signing and tamper detection.

## Smoke checks on the live preview (HTTP)

| Check | Result |
| --- | --- |
| `/api/health` | `{"ok":true,"database":true,"payments":false,"shipping":false,"checkoutOpen":false}` |
| `/`, `/collections`, `/collections?category=bags&sort=price-asc`, `/products/desigual-face-knit-sweater`, `/products/versace-baroque-medusa-t-shirt`, `/cart`, `/checkout`, `/admin`, seven `/info/*` pages | 200 |
| Unknown order `/order/AW-ZZZZZZ`, unknown product | 404 page |
| `/sitemap.xml` | 30 locations (22 confirmed products + 8 static pages) |
| `/robots.txt` | disallows /admin, /checkout, /order, /cart, /api |
| Confirmed product page | `index, follow`, one Product JSON-LD block |
| Flagged product page (AW-011) | `noindex, follow`, no Product JSON-LD |
| Product title | `Desigual face-knit sweater · Atelier Rewear` (no doubled brand) |
| Security headers | CSP, HSTS, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy, COOP on API and page responses |
| `POST /api/newsletter` without Origin | 403 Cross-origin request blocked |
| `POST /api/newsletter` with Origin, valid email | 200 and stored in D1 |
| `POST /api/newsletter` with Origin, bad email | 400 Enter a valid email address |
| `POST /api/cart` with one valid and one unknown ID | 200, invalid line removed, `removed: 1` |
| `POST /api/checkout/initialize` with a valid order while payment is not configured | 503 "Online payment is not connected yet…", stock not touched |
| `POST /api/payments/webhook/paystack` with a bad signature | 503 Payments are not configured |
| `POST /api/admin/login` with no `ADMIN_PASSWORD` secret | 503 Admin is locked |
| Browser: live home page | title, hero h1, seven sections, 14 images, 0 broken, cart button responds |
| Static media | AVIF, WebP, OG image and favicon served 200 from the same origin |

## Checks run on the local dev server (`next dev`)

- Home, collection, product, info pages, cart, checkout and admin returned expected status codes.
- Add to cart: the drawer opens with the line, subtotal R 899, note and promo fields, placeholder tags for unconfirmed delivery, and "Open cart, 1 piece" in the header. The cart is saved in localStorage.
- Checkout page: disabled "Pay online is not open yet" button plus the list of what is missing, order summary with "Delivery: To confirm".
- Admin with a temporary `ADMIN_PASSWORD` in `.dev.vars`: wrong password 401, right password 200 with `aw_admin` cookie, dashboard renders, product PATCH saves a note that shows on the product page, settings PATCH rejects "confirmed without a rate" (400) and saves a valid rate (200), health then reports `shipping: true`, unauthenticated PATCH gets 401, logout clears the cookie. All test changes were reverted and `.dev.vars` deleted.
- First visual pass found and fixed: doubled brand in product titles, misleading footer label ("Under R 1 000" → "Lowest price first"), React warning from the cart drawer `inert` attribute, and a set-state-in-effect lint error in the cart provider.

## What could not be checked

- **Live Paystack payment, callback and webhook delivery.** No `PAYSTACK_SECRET_KEY` was provided. Signature checking and the closed checkout state are tested; a full test-key payment must be run by the owner after adding the key.
- **Admin on the deployed site.** `ADMIN_PASSWORD` is not set on the preview; admin is verified locally with a temporary password and on the preview only in its locked state.
- **Production environment.** Not deployed or published; it needs the owner's OK. Production D1 `DB` exists per the earlier storage step but is not attached to a deployment yet.
- **Real devices and screen readers.** Keyboard flow, focus trap and reduced motion are implemented and reviewed in code, but no screen reader or phone test was run.
- **Email delivery** for newsletter and contact (no email service is wired; messages are stored in D1 for the owner to read in the database).

## Build notes and the fix applied

The Freebuff Sites toolchain for this project pins `@opennextjs/cloudflare` 1.20.12 and `wrangler` 4.148.0. With Next.js 16.5.3, the first deploy returned **502 "Site unavailable"** on every Worker route (static assets were fine). Running the bundled worker locally under `wrangler dev` reproduced the cause:

```
ReferenceError: e is not defined
  at .../next/dist/server/load-manifest.external.js (handler.mjs)
```

The Next 16.5 client-reference manifest contains lazy chunk calls (`e(39756, l[0])`) whose helper is not in scope after the 1.20.12 bundling step. This matches the upstream report that OpenNext 1.20.x breaks on Next 16.5 while 1.21.0+ fixes it. Because `sites_setup prepare_next` resets the adapter to 1.20.12, the fix here was to pin **Next.js 16.4.6** (allowed by the adapter's peer range and by Sites). After that change the bundled worker runs locally and on Cloudflare, and the preview serves all routes. The same Next 16.4.6 build passes typecheck, lint, tests and the Next build.

## Environment

- `next` 16.4.6, `react` 19.x, `@opennextjs/cloudflare` 1.20.12, `wrangler` 4.148.0, `zod` 4.x, `lucide-react`, `sharp`, `tsx`, `eslint` 9.
- Local dev uses `initOpenNextCloudflareForDev({ configPath: "./freebuff.wrangler.jsonc" })`; D1 is bound locally through `freebuff.wrangler.jsonc`.
