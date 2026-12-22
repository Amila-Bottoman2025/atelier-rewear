// Builds the raster brand assets from the archive photography:
// - public/apple-touch-icon.png (180x180, from favicon.svg)
// - public/media/og/og-default.jpg (1200x630 social card)
// Run after optimize-media.mjs.
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const PUBLIC = path.join(ROOT, "public");

await sharp(path.join(PUBLIC, "favicon.svg"), { density: 384 }).resize(180, 180).png().toFile(path.join(PUBLIC, "apple-touch-icon.png"));

const ogDir = path.join(PUBLIC, "media", "og");
await mkdir(ogDir, { recursive: true });

const hero = path.join(ROOT, "media-source", "bpdr010lkk4", "01.jpg");
const base = await sharp(hero).rotate().resize(1200, 630, { fit: "cover", position: "centre" }).toBuffer();
const scrim = Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#17120f" stop-opacity="0.82"/>
      <stop offset="0.55" stop-color="#17120f" stop-opacity="0.18"/>
      <stop offset="1" stop-color="#17120f" stop-opacity="0.05"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#g)"/>
  <rect x="72" y="470" width="72" height="6" fill="#8f2a20"/>
</svg>`);

await sharp(base)
  .composite([{ input: scrim }])
  .jpeg({ quality: 84, mozjpeg: true })
  .toFile(path.join(ogDir, "og-default.jpg"));

console.log("built apple-touch-icon.png and og-default.jpg");
