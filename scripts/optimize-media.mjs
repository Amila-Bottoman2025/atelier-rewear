// Converts the verified source photography in public/media/raw into responsive
// WebP and AVIF variants under public/media/products/<sourceSlug>/.
// Usage: node scripts/optimize-media.mjs
import sharp from "sharp";
import { mkdir, readdir, stat } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const RAW = path.join(ROOT, "media-source");
const OUT = path.join(ROOT, "public", "media", "products");
const WEBP_WIDTHS = [480, 960, 1440];
const AVIF_WIDTH = 960;

async function main() {
  const slugs = await readdir(RAW);
  let count = 0;
  for (const slug of slugs) {
    const dir = path.join(RAW, slug);
    const info = await stat(dir);
    if (!info.isDirectory()) continue;
    const outDir = path.join(OUT, slug);
    await mkdir(outDir, { recursive: true });
    const files = (await readdir(dir)).filter((f) => f.endsWith(".jpg")).sort();
    for (const file of files) {
      const base = file.replace(/\.jpg$/, "");
      const src = path.join(dir, file);
      const meta = await sharp(src).metadata();
      const srcWidth = meta.width ?? 1200;
      for (const width of WEBP_WIDTHS) {
        const w = Math.min(width, srcWidth);
        const dest = path.join(outDir, `${base}-${width}.webp`);
        await sharp(src).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 80, effort: 4 }).toFile(dest);
      }
      const destAvif = path.join(outDir, `${base}-avif.avif`);
      await sharp(src).rotate().resize({ width: Math.min(AVIF_WIDTH, srcWidth), withoutEnlargement: true }).avif({ quality: 52, effort: 4 }).toFile(destAvif);
      count += 1;
    }
    console.log(slug, files.length, "source images");
  }
  console.log("processed", count, "images");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
