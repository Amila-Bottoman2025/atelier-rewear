# Design direction

Notes for the anti-slop pass, following `unslop` by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0, and the guardrails in `everything-claude-code-main`.

## The world

ATELIER REWARE's own photographs are flat-lays on a cream wool rug with oxblood dye, walnut furniture, brass fittings, vinyl records and record players, plus some flag-backdrop studio shots. The site borrows that world: warm paper, dark ink, oxblood as a single accent drawn from the rug, brass only as a hover tone.

## Five-line brief

1. An archive rail in Johannesburg: pre-loved designer and vintage clothes, one piece each, photographed as they are.
2. Warm, collected, a little nostalgic — like a record shop that also sells clothes; newspaper archive meets swing tag.
3. Big quiet serif headlines, monospaced ticket lines, hairline rules, cream paper with a dark charcoal care section.
4. One signature detail: the archive swing tag (`AW-001` codes) and ticket-style spec rows on every card and product page.
5. No gradients as decoration, no glass cards, no icon soup, no fake urgency, no invented warmth.

## Palette (tokens in `app/globals.css`)

- Paper `#f5f1e8`, bone `#f3ede2`, ink `#1d1916`
- Dark section charcoal `#1b1613`
- Accent oxblood `#8f2a20` (from the rug and the dyed yarn in the flat-lays)
- Hairlines in warm stone; muted text in warm grey
- No blue, no purple, no neon, no glossy black

## Type

- Display: Instrument Serif (400) — headlines, product names on cards, section titles
- Interface: Instrument Sans — body, buttons, forms
- Data: IBM Plex Mono — archive codes, ticket lines, eyebrow labels, counts
- All three are self-hosted through `next/font/google`; nothing loads from Google at runtime.

## Copy rules

- British/South African English (“colour”, “organise”, “rand”).
- Plain sentences, no exclamation marks, no “elevate”, “curated for the modern”, “unlock”, “discover the perfect”.
- Real verified facts only. Omit or ask for missing facts rather than displaying unfinished placeholder copy. No lorem ipsum, no invented testimonials, no fake review stars, no made-up “was” prices or countdown timers.

## Layout and motion

- Editorial grid: 1200px container, wide gutters, hairline borders, no rounded cards with heavy shadows.
- Motion restrained to a single fade/slide on the drawer, a short fade when a product enters the cart, and hover underlines. `prefers-reduced-motion` is honoured.
- Cart drawer traps focus, closes on Escape and scrim click, and returns focus to the trigger.

## Accessibility

- Skip link, landmark header/nav/main/footer, one `h1` per page, labelled form fields with hints and `aria-describedby`, error messages with `role="alert"`, status messages with `role="status"`.
- Draggable-free controls, visible focus rings using an oxblood outline offset on every interactive element.
- Images have descriptive alt text (brand, item, view); decorative swatches are `aria-hidden`.
- Colour contrast checked for body copy on paper and on charcoal; placeholders are not low-contrast ghost text.

## What was deliberately left out

- No currency switcher (no reliable ZAR-based rates were available; the brief allows skipping it).
- No Instagram embed (link-out strip only, so nothing breaks when posts move).
- No stock photography, no AI-generated people, no testimonials, no newsletter incentive that doesn't exist.
- No dark-mode toggle (the charcoal care section already provides contrast rhythm).
- No animation library, no UI kit, no Tailwind: plain CSS keeps the payload small.

## Audit notes (new build, not a redesign)

The repository was empty, so there was no existing screen to audit against the forbidden-tells list; the pass was applied while writing components. After a first visual pass in the browser, all headings, cards, buttons and forms were checked against the list:
- removed a duplicated brand in product titles (`Desigual Desigual face-knit sweater`);
- replaced a misleading footer link label (“Under R 1 000” → “Lowest price first”);
- removed a React warning from an `inert` attribute on the cart drawer.

Credit: unslop by Damir Sokolovsky, CC BY 4.0. The footer also links to the original.
