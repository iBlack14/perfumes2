#!/usr/bin/env node
/**
 * Importa el catalogo historico de Fragnifique (JSON + imagenes) y lo prepara
 * para la base de datos. No modifica la carpeta de origen.
 *
 * - Optimiza cada imagen a WebP 1200px dentro de apps/site/public/media/products
 * - Genera packages/db/seed/products.json
 * - Es idempotente: omite imagenes ya convertidas
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const sourceDir = path.resolve(root, "..", "catalogo-fragnifique");
const sourceJson = path.join(sourceDir, "catalogo.json");
const sourceImages = path.join(sourceDir, "imagenes");
const outputImages = path.join(root, "apps", "site", "public", "media", "products");
const outputJson = path.join(root, "packages", "db", "seed", "products.json");

function stripDiacritics(value) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

function slugify(value, fallback = "item") {
  const slug = stripDiacritics(String(value ?? ""))
    .toLowerCase()
    .replace(/&/g, " y ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 100);
  return slug || fallback;
}

function cleanText(value) {
  return String(value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseSizeMl(name) {
  const ml = name.match(/(\d{2,4})\s*ml\b/i);
  if (ml) return Number.parseInt(ml[1], 10);
  const oz = name.match(/(\d+(?:[.,]\d+)?)\s*oz\b/i);
  if (oz) return Math.round(Number.parseFloat(oz[1].replace(",", ".")) * 29.5735);
  return null;
}

function parseConcentration(name) {
  const match = name.match(
    /(extrait\s+de\s+parfum|eau\s+de\s+parfum|eau\s+de\s+toilette|parfum\s+intense|parfum|edp|edt|elixir|cologne)/i,
  );
  if (!match) return "";
  const raw = match[1].toLowerCase();
  if (raw.includes("extrait")) return "Extrait de Parfum";
  if (raw.includes("eau de parfum") || raw === "edp") return "Eau de Parfum";
  if (raw.includes("eau de toilette") || raw === "edt") return "Eau de Toilette";
  if (raw.includes("parfum intense")) return "Parfum Intense";
  if (raw.includes("elixir")) return "Elixir";
  if (raw.includes("cologne")) return "Cologne";
  return "Parfum";
}

const GENDER = { HOMBRE: "hombre", MUJER: "mujer", UNISEX: "unisex" };
const FAMILY = { ARABE: "Árabe", DISEÑADOR: "Diseñador" };
const GENDER_LABEL = { hombre: "para hombre", mujer: "para mujer", unisex: "unisex" };

async function convertImage(localPath) {
  const absolute = path.join(sourceDir, localPath);
  if (!existsSync(absolute)) return null;
  const base = path.basename(localPath, path.extname(localPath));
  const hash = createHash("sha1").update(localPath).digest("hex").slice(0, 8);
  const filename = `${base}-${hash}.webp`;
  const target = path.join(outputImages, filename);
  if (!existsSync(target)) {
    await sharp(absolute, { failOn: "none" })
      .rotate()
      .resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82, effort: 4 })
      .toFile(target);
  }
  return `/media/products/${filename}`;
}

async function main() {
  if (!existsSync(sourceJson)) {
    throw new Error(`No se encontro el catalogo de origen: ${sourceJson}`);
  }
  await mkdir(outputImages, { recursive: true });
  await mkdir(path.dirname(outputJson), { recursive: true });

  const raw = JSON.parse(await readFile(sourceJson, "utf8"));
  console.log(`Origen: ${raw.length} productos`);

  const products = [];
  let optimized = 0;
  let missing = 0;
  const queue = [...raw];
  const concurrency = 4;

  async function worker() {
    while (queue.length > 0) {
      const item = queue.shift();
      if (!item) continue;

      const name = cleanText(item.nombre) || "Producto sin nombre";
      const brand = cleanText(item.marca) || "Sin marca";
      const gender = GENDER[String(item.genero).toUpperCase()] ?? "unisex";
      const family = FAMILY[String(item.modelo).toUpperCase()] ?? cleanText(item.modelo);
      const price = Number(item.precio);
      const priceCents = Number.isFinite(price) && price > 0 && price !== 999 ? Math.round(price * 100) : null;
      const stock = Number.isFinite(Number(item.stock)) ? Math.max(0, Math.trunc(Number(item.stock))) : 0;
      const sizeMl = parseSizeMl(name);
      const concentration = parseConcentration(name);

      let image = null;
      if (item.imagen_local) {
        try {
          image = await convertImage(String(item.imagen_local).replace(/\\/g, "/"));
          if (image) optimized += 1;
        } catch (error) {
          console.warn(`  ! imagen ${item.imagen_local}: ${error.message}`);
        }
      }
      if (!image) missing += 1;

      let description = cleanText(item.descripcion);
      const looksLikeFile = /\.(jpe?g|png|webp|gif|avif)\s*$/i.test(description);
      if (description.length < 40 || looksLikeFile) {
        description = `Fragancia ${GENDER_LABEL[gender]} de ${brand}. Forma parte de nuestra selección de perfumería ${
          family ? family.toLowerCase() : "contemporánea"
        }. Consulta disponibilidad, presentaciones y asesoría personal.`;
      }

      const seoTitle = `${name} · ${brand}`.slice(0, 175);
      const seoDescription = description.slice(0, 300);

      products.push({
        sourceId: String(item.id ?? "").trim(),
        slug: `${slugify(name)}-${slugify(item.id || brand)}`.slice(0, 130),
        name,
        brandName: brand,
        brandSlug: slugify(brand),
        categorySlug: gender,
        description,
        priceCents,
        stock,
        sku: String(item.id ?? "").trim(),
        gender,
        family,
        concentration,
        sizeMl,
        decantAvailable: String(item.decant).toUpperCase() !== "NO",
        images: image ? [image] : [],
        seoTitle,
        seoDescription,
        sourceImage: item.imagen_local ?? null,
      });
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  products.sort((a, b) => a.name.localeCompare(b.name, "es"));

  // Slugs unicos (el ID de origen ya suele serlo; esto cubre duplicados).
  const seen = new Set();
  for (const product of products) {
    let slug = product.slug;
    let n = 2;
    while (seen.has(slug)) slug = `${product.slug}-${n++}`;
    seen.add(slug);
    product.slug = slug;
  }

  await writeFile(
    outputJson,
    JSON.stringify({ generatedAt: new Date().toISOString(), products }, null, 2),
    "utf8",
  );

  console.log(`Productos: ${products.length}`);
  console.log(`Imagenes optimizadas: ${optimized}; sin imagen: ${missing}`);
  console.log(`JSON: ${outputJson}`);
  console.log(`Imagenes: ${outputImages}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
