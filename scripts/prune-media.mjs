// Removes the heaviest variants that the UI never requests:
// 1440w WebP for gallery images after the first, and AVIF after the second.
import { readdir, unlink, stat } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const PRODUCTS = path.join(ROOT, "public", "media", "products");

let removed = 0;
let bytes = 0;
const dirs = await readdir(PRODUCTS);
for (const slug of dirs) {
  const dir = path.join(PRODUCTS, slug);
  const info = await stat(dir);
  if (!info.isDirectory()) continue;
  const files = await readdir(dir);
  for (const file of files) {
    const base = file.split("-")[0];
    const drop = (file.endsWith("-1440.webp") && base !== "01") || (file.endsWith("-avif.avif") && !["01", "02"].includes(base));
    if (!drop) continue;
    const full = path.join(dir, file);
    const size = (await stat(full)).size;
    await unlink(full);
    removed += 1;
    bytes += size;
  }
}
console.log(`removed ${removed} files, freed ${(bytes / 1024 / 1024).toFixed(1)} MB`);
