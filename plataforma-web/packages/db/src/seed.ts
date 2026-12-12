import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { hash } from "bcryptjs";
import {
  defaultSettings,
  parseSectionData,
  settingsSchema,
  slugSchema,
  type SectionType,
  type SiteSettings,
} from "@atelier/shared";
import { closeDb, connectDb } from "./client";
import { loadEnv } from "./env";
import { projectRoot } from "./paths";
import {
  auditLogs,
  banners,
  brands,
  categories,
  inquiries,
  media,
  orders,
  pages,
  passwordResets,
  productVariants,
  products,
  sections,
  sessions,
  settings,
  testimonials,
  users,
} from "./schema";

type SeedProduct = {
  sourceId: string;
  slug: string;
  name: string;
  brandName: string;
  brandSlug: string;
  categorySlug: string;
  description: string;
  priceCents: number | null;
  stock: number;
  sku: string;
  gender: "hombre" | "mujer" | "unisex";
  family: string;
  concentration: string;
  sizeMl: number | null;
  decantAvailable: boolean;
  images: string[];
  seoTitle: string;
  seoDescription: string;
};

function uniqueSlug(base: string, used: Set<string>): string {
  const clean = slugSchema.safeParse(base).success ? base : "seccion";
  let slug = clean;
  let n = 2;
  while (used.has(slug)) slug = `${clean}-${n++}`;
  used.add(slug);
  return slug;
}

async function main() {
  loadEnv();

  if (process.env.NODE_ENV === "production" && process.env.SEED_ALLOW_PROD !== "1") {
    throw new Error("Seed bloqueado en produccion. Usa SEED_ALLOW_PROD=1 solo si es intencional.");
  }

  const seedFile = path.join(projectRoot, "packages/db/seed/products.json");
  if (!existsSync(seedFile)) {
    throw new Error("Falta packages/db/seed/products.json. Restaura el archivo de catálogo incluido en el proyecto.");
  }

  const seedData = JSON.parse(await readFile(seedFile, "utf8")) as { products: SeedProduct[] };
  const sourceProducts = seedData.products;
  if (sourceProducts.length === 0) throw new Error("El catalogo preparado esta vacio.");

  const { db, mode } = await connectDb();

  console.log(`Sembrando ${sourceProducts.length} productos sobre ${mode}...`);

  // Limpieza en orden de dependencias.
  await db.delete(auditLogs);
  await db.delete(passwordResets);
  await db.delete(sessions);
  await db.delete(inquiries);
  await db.delete(orders);
  await db.delete(productVariants);
  await db.delete(products);
  await db.delete(categories);
  await db.delete(brands);
  await db.delete(testimonials);
  await db.delete(banners);
  await db.delete(sections);
  await db.delete(pages);
  await db.delete(media);
  await db.delete(users);
  await db.delete(settings);

  /* ------------------------------ Usuarios ------------------------------ */
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "admin@oasisperfum.local").toLowerCase();
  let adminPassword = process.env.SEED_ADMIN_PASSWORD || "";
  let generatedPassword = false;
  if (!adminPassword) {
    adminPassword = `Fg-${crypto.randomUUID().slice(0, 8)}-${crypto.randomUUID().slice(0, 4)}`;
    generatedPassword = true;
  }
  const passwordHash = await hash(adminPassword, 12);
  const ownerId = crypto.randomUUID();

  await db.insert(users).values({
    id: ownerId,
    name: "Propietario",
    email: adminEmail,
    passwordHash,
    role: "owner",
    active: true,
  });

  if (generatedPassword) {
    await mkdir(path.join(projectRoot, "data"), { recursive: true });
    const credentialsPath = path.join(projectRoot, "data/admin-credentials.txt");
    await writeFile(
      credentialsPath,
      `Panel administrativo\nEmail: ${adminEmail}\nPassword: ${adminPassword}\nGenerado: ${new Date().toISOString()}\nCambia la contrasena al ingresar.\n`,
      "utf8",
    );
    console.log(`Credenciales generadas en ${credentialsPath}`);
  }

  /* ------------------------------ Marcas -------------------------------- */
  const brandMap = new Map<string, { id: string; name: string; count: number }>();
  for (const product of sourceProducts) {
    const existing = brandMap.get(product.brandSlug);
    if (existing) existing.count += 1;
    else brandMap.set(product.brandSlug, { id: crypto.randomUUID(), name: product.brandName, count: 1 });
  }

  const brandRows = [...brandMap.entries()]
    .sort((a, b) => b[1].count - a[1].count || a[1].name.localeCompare(b[1].name, "es"))
    .map(([slug, brand], index) => ({
      id: brand.id,
      name: brand.name,
      slug,
      description: `${brand.count} ${brand.count === 1 ? "fragancia disponible" : "fragancias disponibles"} en el catálogo.`,
      logo: "",
      featured: index < 8,
      sortOrder: index,
      active: true,
    }));

  await db.insert(brands).values(brandRows);

  /* ---------------------------- Categorias ------------------------------ */
  const categoryDefs = [
    { slug: "hombre", name: "Hombre", description: "Fragancias masculinas de estela profunda." },
    { slug: "mujer", name: "Mujer", description: "Composiciones florales, amaderadas y gourmand." },
    { slug: "unisex", name: "Unisex", description: "Aromas que no entienden de etiquetas." },
  ];

  const categoryImages = new Map<string, string>();
  for (const product of sourceProducts) {
    if (product.images[0] && !categoryImages.has(product.categorySlug)) {
      categoryImages.set(product.categorySlug, product.images[0]);
    }
  }

  const categoryRows = categoryDefs.map((category, index) => ({
    id: crypto.randomUUID(),
    ...category,
    image: categoryImages.get(category.slug) ?? "",
    sortOrder: index,
    active: true,
  }));
  await db.insert(categories).values(categoryRows);
  const categoryBySlug = new Map(categoryRows.map((category) => [category.slug, category]));

  /* ------------------------------ Productos ----------------------------- */
  const featuredCandidates = sourceProducts.filter(
    (product) => product.images.length > 0 && product.stock > 0 && product.priceCents !== null,
  );
  const pickedByBrand = new Map<string, SeedProduct>();
  for (const product of featuredCandidates) {
    if (!pickedByBrand.has(product.brandSlug) && pickedByBrand.size < 8) {
      pickedByBrand.set(product.brandSlug, product);
    }
  }
  const featuredProducts = [...pickedByBrand.values()];
  for (const product of featuredCandidates) {
    if (featuredProducts.length >= 8) break;
    if (!featuredProducts.includes(product)) featuredProducts.push(product);
  }
  const featuredIds = new Set(featuredProducts.slice(0, 8).map((product) => product.sourceId));

  const today = new Date();
  const productRows = sourceProducts.map((product, index) => {
    const brand = brandMap.get(product.brandSlug);
    const category = categoryBySlug.get(product.categorySlug);
    if (!brand) throw new Error(`Marca no encontrada: ${product.brandSlug}`);
    const id = crypto.randomUUID();
    (product as SeedProduct & { id: string }).id = id;
    return {
      id,
      sourceId: product.sourceId,
      slug: product.slug,
      name: product.name,
      brandId: brand.id,
      categoryId: category?.id ?? null,
      description: product.description,
      priceCents: product.priceCents,
      compareAtPriceCents: null,
      stock: product.stock,
      sku: product.sku,
      status: "published" as const,
      featured: featuredIds.has(product.sourceId),
      isNew: false,
      images: product.images,
      gender: product.gender,
      family: product.family,
      concentration: product.concentration,
      sizeMl: product.sizeMl,
      decantAvailable: product.decantAvailable,
      seoTitle: product.seoTitle,
      seoDescription: product.seoDescription,
      createdAt: new Date(today.getTime() - index * 60_000),
    };
  });

  for (let i = 0; i < productRows.length; i += 100) {
    await db.insert(products).values(productRows.slice(i, i + 100));
  }

  const featuredWithIds = sourceProducts
    .filter((product) => featuredIds.has(product.sourceId))
    .map((product) => ({
      id: (product as SeedProduct & { id: string }).id,
      slug: product.slug,
      name: product.name,
      image: product.images[0] ?? "",
    }));

  const heroImage = featuredWithIds[0]?.image ?? categoryRows[0]?.image ?? "";

  /* ----------------------------- Contenido ------------------------------ */
  const siteSettings: SiteSettings = settingsSchema.parse({
    ...defaultSettings,
    brand: {
      ...defaultSettings.brand,
      name: "Oasis Perfúm",
      tagline: "Tu esencia, tu oasis",
      description:
        "Perfumería de autor en Perú. Fragancias árabes y de diseñador seleccionadas una a una, con asesoría personal para encontrar tu firma.",
      // Las rutas /oasis-* están en /public y el schema solo permite media/uploads.
      // En el sitio se usan como fallback visual cuando estos campos están vacíos.
      logo: "",
      favicon: "",
    },
    contact: {
      ...defaultSettings.contact,
      whatsapp: "",
      phone: "",
      email: "",
      address: "",
      hours: [],
      mapUrl: "",
    },
    seo: {
      ...defaultSettings.seo,
      titleTemplate: "%s | Oasis Perfúm",
      description:
        "Catálogo de perfumes árabes y de diseñador en Perú. Descubre tu próxima firma olfativa con asesoría personal.",
      ogImage: heroImage,
    },
    theme: {
      ...defaultSettings.theme,
      displayFont: "fraunces",
      accent: "#A98A5B",
      surface: "#F3EEE4",
      ink: "#17140F",
      announcement: "Envíos a todo el Perú · Asesoría personal",
    },
    navigation: [
      { label: "Catálogo", href: "/catalogo" },
      { label: "Marcas", href: "/marcas" },
      { label: "Nosotros", href: "/nosotros" },
      { label: "Contacto", href: "/contacto" },
    ],
  });

  await db.insert(settings).values({ id: 1, data: siteSettings });

  const sectionDefs: Array<{ type: SectionType; data: unknown }> = [
    {
      type: "hero",
      data: {
        eyebrow: "Perfumería de autor · Perú",
        title: "El arte de oler",
        titleAccent: "distinto.",
        subtitle:
          "Una selección de perfumería árabe y de diseñador, curada para encontrar una firma que se sienta tuya.",
        image: heroImage,
        productSlug: featuredWithIds[0]?.slug ?? "",
        primaryCta: { label: "Explorar catálogo", href: "/catalogo" },
        secondaryCta: { label: "Nuestra historia", href: "/nosotros" },
        note: "Selección curada · Asesoría personal",
      },
    },
    {
      type: "marquee",
      data: {
        items: ["Lattafa", "Armaf", "Rasasi", "French Avenue", "Rayhaan", "Maison Alhambra", "Afnan", "Bharara"],
      },
    },
    {
      type: "categories",
      data: {
        eyebrow: "Explora por carácter",
        title: "Tres formas de habitar un aroma.",
        description: "Filtra por universo y encuentra la familia que mejor conversa contigo.",
      },
    },
    {
      type: "featured",
      data: {
        eyebrow: "Selección de la casa",
        title: "Piezas que vale la pena detenerse a oler.",
        description: "Una edición corta de fragancias elegidas por carácter, no por tendencia.",
        productIds: featuredWithIds.map((product) => product.id),
        limit: 8,
      },
    },
    {
      type: "editorial",
      data: {
        eyebrow: "El criterio",
        title: "Menos ruido. Más carácter.",
        paragraphs: [
          "Un catálogo no debería sentirse como una bodega. Cada fragancia que entra a Oasis Perfúm pasa por una pregunta simple: ¿tiene algo que decir?",
          "Seleccionamos por estela, evolución y personalidad. Después te ayudamos a encontrar la que se adapta a tu piel, tu clima y tu forma de habitar el día.",
        ],
        image: featuredWithIds[1]?.image ?? heroImage,
        quote: "El perfume no se elige con los ojos. Se elige con la memoria.",
        signature: "Oasis Perfúm",
      },
    },
    {
      type: "bento",
      data: {
        eyebrow: "La experiencia",
        title: "Comprar perfume, sin adivinar.",
        items: [
          {
            title: "Curaduría real",
            text: "Selección editada de casas árabes y de diseñador, sin catálogos infinitos.",
            icon: "compass",
            tone: "dark",
          },
          {
            title: "Asesoría 1:1",
            text: "Cuéntanos qué te gusta y te orientamos hacia una fragancia coherente contigo.",
            icon: "sparkles",
            tone: "light",
          },
          {
            title: "Compra directa",
            text: "Armas tu selección y coordinamos disponibilidad, pago y entrega sin intermediarios.",
            icon: "shield",
            tone: "light",
          },
          {
            title: "Atención cercana",
            text: "Seguimiento antes y después de tu compra, por el canal que prefieras.",
            icon: "leaf",
            tone: "accent",
          },
        ],
      },
    },
    {
      type: "testimonials",
      data: { eyebrow: "Voces", title: "Lo que se dice de Oasis Perfúm." },
    },
    {
      type: "cta",
      data: {
        eyebrow: "¿No sabes por dónde empezar?",
        title: "Encuentra tu próxima firma con ayuda.",
        text: "Escríbenos con lo que sueles usar o con la sensación que buscas. Te respondemos con opciones concretas.",
        buttonLabel: "Ir a contacto",
      },
    },
  ];

  const sectionRows = sectionDefs.map((section, index) => {
    const data = parseSectionData(section.type, section.data);
    return {
      id: crypto.randomUUID(),
      pageSlug: "home",
      type: section.type,
      sortOrder: index,
      visible: true,
      data,
    };
  });
  await db.insert(sections).values(sectionRows);

  const aboutId = crypto.randomUUID();
  await db.insert(pages).values({
    id: aboutId,
    slug: "nosotros",
    title: "Nosotros",
    status: "published",
    seoTitle: "Nosotros | Oasis Perfúm",
    seoDescription:
      "Conoce el criterio curatorial de Oasis Perfúm y cómo seleccionamos cada fragancia del catálogo.",
  });

  const aboutContent = parseSectionData("richText", {
    title: "Una perfumería con criterio, no con prisa.",
    blocks: [
      {
        type: "p",
        text: "Oasis Perfúm nace de una idea sencilla: elegir mejor, no elegir más. Reunimos fragancias árabes y de diseñador que tienen una identidad clara y una evolución interesante en piel.",
      },
      { type: "h2", text: "Cómo seleccionamos" },
      {
        type: "p",
        text: "Observamos la apertura, el corazón y el fondo; la estela; y cómo se comporta la fragancia en distintos climas. Después decidimos si merece un lugar en el catálogo.",
      },
      {
        type: "quote",
        text: "Un buen perfume no te tapa. Te revela.",
      },
      {
        type: "p",
        text: "Si no estás seguro de por dónde empezar, escríbenos. La asesoría es parte del servicio, no un extra.",
      },
    ],
  });

  await db.insert(sections).values({
    id: crypto.randomUUID(),
    pageSlug: "nosotros",
    type: "richText",
    sortOrder: 0,
    visible: true,
    data: aboutContent,
  });

  await db.insert(auditLogs).values({
    userId: ownerId,
    action: "seed",
    entity: "system",
    entityId: "catalog",
    meta: { products: productRows.length, mode },
    ip: "local",
  });

  const stockCount = productRows.filter((product) => product.stock > 0).length;
  console.log("");
  console.log("Seed completado.");
  console.log(`  Productos: ${productRows.length} (${stockCount} con stock)`);
  console.log(`  Marcas: ${brandRows.length}`);
  console.log(`  Categorias: ${categoryRows.length}`);
  console.log(`  Destacados: ${featuredWithIds.length}`);
  console.log(`  Admin: ${adminEmail}`);
  if (!generatedPassword) console.log("  Password: definida en SEED_ADMIN_PASSWORD");
  console.log("");

  await closeDb();
}

main().catch(async (error) => {
  console.error(error);
  await closeDb().catch(() => {});
  process.exit(1);
});
