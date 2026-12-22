# [CONFIRM FROM IG] checklist

Everything marked `[CONFIRM FROM IG]` on the storefront is a detail the brand has not published yet. None of it is invented, and none of it appears in metadata, JSON-LD or the sitemap. Send these questions to @atelierreware (or update Admin → Settings / Products directly).

## 1. Delivery rates (blocks online checkout)

Branch:

> Hi! We are setting up online payment. What do you charge for delivery by Paxi, Pudo or Pargo pickup point, and is there a free-delivery threshold?

Set the answer in **Admin → Settings**: flat delivery rate in rand, free-delivery amount (leave empty if none), tick “Delivery rate is confirmed”, save. Online checkout opens only after this is saved **and** `PAYSTACK_SECRET_KEY` is set.

## 2. Returns, exchanges and cancellation

Question: Do you accept returns or exchanges? If yes: in what condition, within how many days, who pays return delivery, and are sale pieces / bags final sale? What happens if an item arrives not as described?

Update: `app/info/returns/page.tsx` (replace the placeholder blocks) and the return-policy line on `/checkout`.

## 3. Dispatch and handling

Published on Yaga: “Usually ships in 24 hours”, processing time 2 days, pickup points via Paxi, Pudo and Pargo. Confirm these are still true for direct orders, and by when an order placed on Friday ships.

Update: `app/info/shipping/page.tsx` if anything differs from the current copy.

## 4. Garment care policy

Question: Do you clean or steam pieces before sending them? What do you recommend for knitwear, silk and tailoring? Are all pieces sent as photographed?

Update: `app/page.tsx` (care section, “Care policy” row) and the care block on product pages (`app/products/[slug]/page.tsx`).

## 5. Size chart

The brand quotes garment sizes as listed (S–2XL, numeric EU/UK sizes like 34, 42, 44, 48, 52). Confirm whether numeric sizes are EU or UK, and whether measurements are taken flat or on the body.

Update: `app/info/sizing/page.tsx`.

## 6. Contact and response times

No email address is published on Instagram or Yaga. Confirm: the best contact email, expected reply time on Instagram DM (currently stated as “usually within 24 hours” only where verified — check `/info/contact`), and whether buyers may collect in Johannesburg.

Update: `app/info/contact/page.tsx`.

## 7. Legal and privacy details

Confirm the legal/trading name and registration details (if any) to show in the footer and Terms, the business address for POPIA requests, and the Information Officer contact.

Update: `app/info/privacy/page.tsx`, `app/info/terms/page.tsx`.

## 8. Looks, measurements and fit on individual pieces

The fit line on product pages only appears when the listing description states it. For pieces where fit is unknown, ask the brand if they can add a measurement (pit-to-pit, length, waist) or a fit note. Update in Admin → Products → Details.

## 9. Six listings that contradict themselves on Yaga (currently `noindex`)

Each of these has a `confirm` flag in `data/catalog.json`. The shop shows conflicting size, brand or colour between the listing fields and the written description. Confirm the correct value, then update the product in Admin → Products (or edit `data/catalog.json`, reset the D1 seed, and redeploy). Removing the flags makes the page eligible for Google, Product JSON-LD and the sitemap.

| ID | Item | Conflict |
| --- | --- | --- |
| AW-007 | Dunhill pleated trousers | Listing colour “Black”, description says dark blue/navy |
| AW-011 | Versace baroque Medusa T-shirt | Size field 44, description says 48 |
| AW-015 | Fascino satin cropped jacket | Size field 42, description says 48 |
| AW-017 | Red leather satchel bag | Brand field says Tory Burch, title/brand line says Ralph Lauren (verify brand) |
| AW-020 | Torras leather-detail sweatshirt | Size field 44, description says EU 52 |
| AW-021 | Polo Ralph Lauren long-sleeve polo | Size field XL, description says XXL |
| AW-022 | Ferrari racing polo shirt | No size given at all |

## 10. Archive facts that are now public

These came from the Yaga shop and Instagram on 22 December 2026. Re-check them when the drop changes; the home ledger and category counts are calculated live from the database.

- 28 pieces listed, 20 distinct labels, R650 to R5 000.
- “Usually ships in 24 hours” — Yaga shop.
- A project by @clothingandcharacter — Instagram bio.
- Shop link: `yaga.co.za/atelier-rewear`.
