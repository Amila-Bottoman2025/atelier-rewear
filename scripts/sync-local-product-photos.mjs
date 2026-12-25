import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

const catalogPath = path.resolve("data/catalog.json");
const mediaRoot = path.resolve("public/media/products");
const write = process.argv.includes("--write");
const unknownArgs = process.argv.slice(2).filter((arg) => arg !== "--write");
if (unknownArgs.length > 0) {
  throw new Error(`Unknown option: ${unknownArgs[0]}`);
}

const catalog = JSON.parse(await readFile(catalogPath, "utf8"));
const updatedCatalog = [...catalog];
let changed = 0;

for (let index = 0; index < catalog.length; index++) {
  const product = catalog[index];
  const imageFolder = product.images?.[0]?.match(/^\/media\/products\/([^/]+)\//)?.[1];
  const folderName = product.sourceSlug || imageFolder || product.slug;
  if (!/^[a-z0-9-]+$/.test(folderName)) {
    throw new Error(`Invalid photo folder for ${product.slug}: ${folderName}`);
  }

  let files;
  try {
    files = await readdir(path.join(mediaRoot, folderName), { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") {
      console.warn(`${product.slug}: photo folder not found; keeping ${product.images?.length ?? 0} catalog photos`);
      continue;
    }
    throw error;
  }

  const numbers = files
    .filter((file) => file.isFile())
    .map((file) => file.name.match(/^(\d+)-480\.webp$/)?.[1])
    .filter(Boolean)
    .sort((a, b) => Number(a) - Number(b));
  if (numbers.length === 0) {
    console.warn(`${product.slug}: no NN-480.webp photos found; keeping ${product.images?.length ?? 0} catalog photos`);
    continue;
  }

  const images = numbers.map((number) => `/media/products/${folderName}/${number}`);
  const currentImages = product.images ?? [];
  if (images.length === currentImages.length && images.every((image, i) => image === currentImages[i])) {
    continue;
  }

  changed++;
  console.log(`${product.slug}: ${currentImages.length} catalog photos -> ${images.length} local photos`);
  updatedCatalog[index] = { ...product, images };
}

if (write && changed > 0) {
  await writeFile(catalogPath, `${JSON.stringify(updatedCatalog, null, 1)}\n`);
  console.log(`Updated ${changed} catalog entries.`);
} else if (!write && changed > 0) {
  console.log(`${changed} catalog entries would change. Re-run with -- --write to apply.`);
} else {
  console.log("All catalog photo lists match the local image folders.");
}
