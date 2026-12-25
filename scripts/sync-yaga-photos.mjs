import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const catalogPath = path.resolve("data/catalog.json");
const mediaRoot = path.resolve("public/media/products");
const reportOnly = process.argv.includes("--report-only");
const catalog = JSON.parse(await (await import("node:fs/promises")).readFile(catalogPath, "utf8"));

function extractYagaImages(html, sourceSlug) {
  const images = new Set();
  const directMatches = html.matchAll(/https:\/\/images\.yaga\.co\.za\/[^"'\\s]+/gi);
  for (const match of directMatches) {
    const url = match[0].replace(/&amp;/g, "&");
    if (sourceSlug && url.includes(`/images.yaga.co.za/${sourceSlug}/`) === false) continue;
    if (/\.(?:jpeg|jpg|png|webp)(?:\?.*)?$/.test(url)) {
      images.add(url.replace(/\?.*$/, "?s=600"));
    }
  }
  const scripts = html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  for (const match of scripts) {
    try {
      const json = JSON.parse(match[1]);
      const nodes = Array.isArray(json) ? json : [json];
      for (const node of nodes) {
        const values = Array.isArray(node.image) ? node.image : node.image ? [node.image] : [];
        for (const value of values) {
          if (typeof value === "string") images.add(value.replace(/\?.*$/, "?s=600"));
        }
      }
    } catch {
      // Ignore unrelated or malformed JSON-LD blocks.
    }
  }
  return [...images];
}

async function downloadVariant(url, folder, number) {
  const response = await fetch(url, { headers: { "User-Agent": "Atelier-Rewear-Photo-Sync/1.0" }, signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const base = path.join(folder, String(number).padStart(2, "0"));
  await Promise.all([
    sharp(bytes).resize({ width: 480, withoutEnlargement: true }).webp({ quality: 82 }).toFile(`${base}-480.webp`),
    sharp(bytes).resize({ width: 960, withoutEnlargement: true }).webp({ quality: 84 }).toFile(`${base}-960.webp`),
    sharp(bytes).resize({ width: 1440, withoutEnlargement: true }).webp({ quality: 86 }).toFile(`${base}-1440.webp`),
    sharp(bytes).resize({ width: 960, withoutEnlargement: true }).avif({ quality: 58 }).toFile(`${base}-avif.avif`),
  ]);
}

const report = [];
const updatedCatalog = [...catalog];

async function syncProduct(product) {
  const listingUrl = product.sourceUrl;
  if (!listingUrl) {
    report.push({ slug: product.slug, current: product.images.length, yaga: "unknown", status: "Missing Yaga sourceUrl" });
    return;
  }
  try {
    const response = await fetch(listingUrl, { headers: { "User-Agent": "Atelier-Rewear-Photo-Sync/1.0" }, signal: AbortSignal.timeout(20_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const yagaImages = extractYagaImages(await response.text(), product.sourceSlug);
    if (yagaImages.length === 0) {
      report.push({ slug: product.slug, current: product.images.length, yaga: 0, status: "No Yaga images found" });
      return;
    }
    if (reportOnly) {
      report.push({
        slug: product.slug,
        current: product.images.length,
        yaga: yagaImages.length,
        status: yagaImages.length > product.images.length ? "Missing local photos" : "Counts match",
      });
      return;
    }

    const folderName = product.sourceSlug || product.slug;
    const folder = path.join(mediaRoot, folderName);
    await mkdir(folder, { recursive: true });

    for (let i = 0; i < yagaImages.length; i++) {
      await downloadVariant(yagaImages[i], folder, i + 1);
    }

    const images = yagaImages.map((_, i) => `/media/products/${folderName}/${String(i + 1).padStart(2, "0")}`);
    const catalogIndex = updatedCatalog.findIndex((item) => item.id === product.id);
    if (catalogIndex >= 0) updatedCatalog[catalogIndex] = { ...product, images, imageCount: images.length };
    report.push({ slug: product.slug, current: product.images.length, yaga: yagaImages.length, status: "Synced" });
  } catch (error) {
    report.push({ slug: product.slug, current: product.images.length, yaga: "unknown", status: String(error.message || error) });
  }
}

for (let i = 0; i < catalog.length; i += 4) {
  await Promise.all(catalog.slice(i, i + 4).map(syncProduct));
}

await writeFile(catalogPath, `${JSON.stringify(updatedCatalog, null, 1)}\n`);
await writeFile("yaga-photo-sync-report.json", `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report, null, 2));
