/**
 * Prueba de humo end-to-end del panel administrativo.
 *
 * Requiere API en 127.0.0.1:4000, admin en 127.0.0.1:3001 y sitio en 127.0.0.1:3000.
 * Crea datos temporales y los elimina al final.
 *
 * Uso: node scripts/smoke-admin.mjs
 */
import fs from "node:fs/promises";
import path from "node:path";

const ADMIN = "http://127.0.0.1:3001";
const SITE = "http://127.0.0.1:3000";
const stamp = Date.now().toString(36);

let cookie = "";
const results = [];
const cleanup = [];
let pendingOrderId = null;

function scheduleDelete(pathname) {
  cleanup.push(pathname);
}

function log(ok, label, detail = "") {
  results.push({ ok, label, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
}

async function request(base, pathname, { method = "GET", body, headers = {} } = {}) {
  const init = { method, headers: { Accept: "application/json", ...headers }, redirect: "manual" };
  if (cookie) init.headers.Cookie = cookie;
  if (body instanceof FormData) {
    init.body = body;
  } else if (body !== undefined) {
    init.headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }

  const response = await fetch(`${base}${pathname}`, init);
  const setCookie = response.headers.getSetCookie?.() ?? [];
  for (const line of setCookie) {
    const match = /^atelier_session=([^;]*)/.exec(line);
    if (match) cookie = `atelier_session=${match[1]}`;
  }

  let payload = null;
  const text = await response.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }
  return { status: response.status, payload };
}

function assert(condition, label, detail = "") {
  log(Boolean(condition), label, condition ? detail : detail || "respuesta inesperada");
  if (!condition) throw new Error(`Falló: ${label} ${detail}`);
}

async function login() {
  const env = await fs.readFile(path.resolve(".env"), "utf8");
  const read = (key) => {
    const line = env.split(/\r?\n/).find((entry) => entry.startsWith(`${key}=`));
    return line ? line.slice(key.length + 1).trim() : "";
  };
  const email = read("SEED_ADMIN_EMAIL");
  const password = read("SEED_ADMIN_PASSWORD");
  const response = await request(ADMIN, "/api/auth/login", {
    method: "POST",
    body: { email, password },
  });
  assert(response.status === 200 && response.payload?.user?.role === "owner", "Login de propietario");
}

async function main() {
  await login();

  /* Dashboard, actividad y respaldo */
  const dashboard = await request(ADMIN, "/api/admin/dashboard");
  assert(dashboard.status === 200 && dashboard.payload?.stats?.products >= 715, "Dashboard con estadísticas", `${dashboard.payload?.stats?.products} productos`);

  const activity = await request(ADMIN, "/api/admin/activity?limit=5");
  assert(activity.status === 200 && Array.isArray(activity.payload?.activity), "Registro de actividad");

  const backup = await request(ADMIN, "/api/admin/backup");
  assert(backup.status === 200 && backup.payload?.format === "atelier-backup@1", "Respaldo JSON");

  /* Categoría */
  const categoryName = `Smoke Categoría ${stamp}`;
  const categoryCreate = await request(ADMIN, "/api/admin/catalog/categories", {
    method: "POST",
    body: { name: categoryName, description: "Temporal", sortOrder: 99, active: true },
  });
  const categoryId = categoryCreate.payload?.category?.id;
  assert(categoryCreate.status === 201 && categoryId, "Crear categoría");
  scheduleDelete(`/api/admin/catalog/categories/${categoryId}`);

  const categoryUpdate = await request(ADMIN, `/api/admin/catalog/categories/${categoryId}`, {
    method: "PUT",
    body: { name: `${categoryName} editada`, description: "Editada", sortOrder: 98, active: true },
  });
  assert(categoryUpdate.status === 200, "Editar categoría");

  /* Marca temporal para el producto */
  const brandCreate = await request(ADMIN, "/api/admin/catalog/brands", {
    method: "POST",
    body: { name: `Smoke Marca ${stamp}`, description: "Temporal", sortOrder: 99, active: true },
  });
  const brandId = brandCreate.payload?.brand?.id;
  assert(brandCreate.status === 201 && brandId, "Crear marca");
  scheduleDelete(`/api/admin/catalog/brands/${brandId}`);

  /* Producto con variante */
  const productName = `Smoke Perfume ${stamp}`;
  const productCreate = await request(ADMIN, "/api/admin/catalog/products", {
    method: "POST",
    body: {
      name: productName,
      brandId,
      categoryId,
      description: "Producto temporal para prueba de humo.",
      priceCents: 12345,
      stock: 5,
      sku: `SMOKE-${stamp}`,
      status: "published",
      featured: false,
      isNew: true,
      gender: "unisex",
      family: "Amaderada",
      concentration: "Eau de Parfum",
      sizeMl: 100,
      decantAvailable: true,
      images: [],
      variants: [{ name: "Decant 5 ml", sizeMl: 5, priceCents: 1900, stock: 3, sku: `SMOKE-${stamp}-5` }],
    },
  });
  const product = productCreate.payload?.product;
  const productId = product?.id;
  assert(productCreate.status === 201 && productId, "Crear producto con variante");
  scheduleDelete(`/api/admin/catalog/products/${productId}`);
  assert(product?.variants?.length === 1, "Variante persistida", `${product?.variants?.length}`);
  const variantId = product.variants[0].id;
  assert(product?.slug?.includes("smoke-perfume"), "Slug generado", product?.slug);

  const productRead = await request(ADMIN, `/api/admin/catalog/products/${productId}`);
  assert(productRead.status === 200 && productRead.payload?.product?.name === productName, "Leer producto en el panel");

  const publicList = await request(SITE, `/api/products?q=${encodeURIComponent(productName)}&limit=5`);
  assert(
    publicList.status === 200 && publicList.payload?.items?.some((item) => item.id === productId),
    "Producto visible en la API pública",
  );

  const publicPage = await request(SITE, `/producto/${product.slug}`);
  assert(publicPage.status === 200, "Ficha pública del producto", `HTTP ${publicPage.status}`);

  const productUpdate = await request(ADMIN, `/api/admin/catalog/products/${productId}`, {
    method: "PUT",
    body: {
      name: `${productName} editado`,
      brandId,
      categoryId,
      description: "Producto temporal editado.",
      priceCents: 13000,
      stock: 5,
      sku: `SMOKE-${stamp}`,
      status: "published",
      featured: false,
      isNew: true,
      gender: "unisex",
      family: "Amaderada",
      concentration: "Eau de Parfum",
      sizeMl: 100,
      decantAvailable: true,
      images: [],
      variants: [{ id: variantId, name: "Decant 5 ml", sizeMl: 5, priceCents: 2000, stock: 3, sku: `SMOKE-${stamp}-5` }],
    },
  });
  assert(productUpdate.status === 200, "Editar producto");
  assert(productUpdate.payload?.product?.variants?.[0]?.id === variantId, "Editar conserva la identidad de la variante");
  assert(productUpdate.payload?.product?.variants?.[0]?.sku === `SMOKE-${stamp}-5`, "Editar conserva el SKU de la variante");

  /* Pedido público + cambio de estado */
  const orderCreate = await request(SITE, "/api/orders", {
    method: "POST",
    body: {
      customerName: "Cliente Smoke",
      phone: "+51900000000",
      email: "smoke@example.com",
      note: "Pedido de prueba automatizada",
      items: [{ productId, variantId: null, quantity: 2 }],
    },
  });
  const orderId = orderCreate.payload?.order?.id ?? orderCreate.payload?.id;
  assert(orderCreate.status === 201 && orderId, "Crear pedido desde la API pública", JSON.stringify(orderCreate.payload).slice(0, 120));
  pendingOrderId = orderId;
  scheduleDelete(`/api/admin/orders/${orderId}`);

  const orderStatus = await request(ADMIN, `/api/admin/orders/${orderId}/status`, {
    method: "PATCH",
    body: { status: "cancelled" },
  });
  assert(orderStatus.status === 200, "Cancelar pedido (restaura stock)");
  pendingOrderId = null;

  const orderRead = await request(ADMIN, `/api/admin/orders/${orderId}`);
  assert(orderRead.status === 200 && orderRead.payload?.order?.status === "cancelled", "Leer pedido en el panel");

  /* Consulta pública + estado */
  const inquiryCreate = await request(SITE, "/api/inquiries", {
    method: "POST",
    body: {
      name: "Consulta Smoke",
      phone: "+51900000000",
      email: "smoke@example.com",
      message: "Mensaje de prueba automatizada con longitud suficiente.",
      productId,
    },
  });
  const inquiryId = inquiryCreate.payload?.inquiry?.id ?? inquiryCreate.payload?.id;
  assert(inquiryCreate.status === 201 && inquiryId, "Crear consulta desde la API pública");
  scheduleDelete(`/api/admin/inquiries/${inquiryId}`);

  const inquiryStatus = await request(ADMIN, `/api/admin/inquiries/${inquiryId}`, {
    method: "PATCH",
    body: { status: "contacted" },
  });
  assert(inquiryStatus.status === 200, "Actualizar estado de consulta");

  /* Sección en página temporal */
  const pageSlug = `smoke-${stamp}`;
  const pageCreate = await request(ADMIN, "/api/admin/content/pages", {
    method: "POST",
    body: { title: `Smoke Página ${stamp}`, slug: pageSlug, status: "draft", seoTitle: "", seoDescription: "" },
  });
  const pageId = pageCreate.payload?.page?.id;
  assert(pageCreate.status === 201 && pageId, "Crear página");
  scheduleDelete(`/api/admin/content/pages/${pageId}`);

  const sectionCreate = await request(ADMIN, "/api/admin/content/sections", {
    method: "POST",
    body: {
      pageSlug,
      type: "richText",
      sortOrder: 0,
      visible: true,
      data: { title: "Sección temporal", blocks: [{ type: "p", text: "Contenido de prueba." }] },
    },
  });
  const sectionId = sectionCreate.payload?.id;
  assert(sectionCreate.status === 201 && sectionId, "Crear sección");
  scheduleDelete(`/api/admin/content/sections/${sectionId}`);

  const sectionDraft = await request(ADMIN, `/api/admin/content/sections/${sectionId}`, {
    method: "PUT",
    body: { data: { title: "Sección temporal editada", blocks: [{ type: "p", text: "Contenido editado." }] }, publish: false },
  });
  assert(sectionDraft.status === 200, "Guardar borrador de sección");

  const sectionsList = await request(ADMIN, `/api/admin/content/sections?page=${pageSlug}`);
  const sectionRow = sectionsList.payload?.sections?.[0];
  assert(sectionRow?.hasDraft === true, "Borrador de sección detectado");

  const sectionPublish = await request(ADMIN, `/api/admin/content/sections/${sectionId}/publish`, { method: "POST" });
  assert(sectionPublish.status === 200, "Publicar sección");

  const sectionToggle = await request(ADMIN, `/api/admin/content/sections/${sectionId}`, {
    method: "PUT",
    body: { visible: false },
  });
  assert(sectionToggle.status === 200, "Ocultar sección");

  const sectionReorder = await request(ADMIN, "/api/admin/content/sections/reorder", {
    method: "POST",
    body: { pageSlug, order: [{ id: sectionId, sortOrder: 0 }] },
  });
  assert(sectionReorder.status === 200, "Reordenar secciones");
  const sectionShow = await request(ADMIN, `/api/admin/content/sections/${sectionId}`, {
    method: "PUT",
    body: { visible: true },
  });
  assert(sectionShow.status === 200, "Mostrar sección editorial");

  const publishPage = await request(ADMIN, `/api/admin/content/pages/${pageId}`, {
    method: "PUT",
    body: {
      title: `Smoke Página ${stamp}`,
      slug: pageSlug,
      status: "published",
      seoTitle: `Prueba ${stamp}`,
      seoDescription: "Página publicada para comprobar la ruta editorial.",
    },
  });
  assert(publishPage.status === 200, "Publicar página editorial");
  const publishedPage = await request(SITE, `/api/pages/${pageSlug}`);
  assert(publishedPage.status === 200 && publishedPage.payload?.slug === pageSlug, "Página publicada en la API");
  const editorialPage = await request(SITE, `/${pageSlug}`);
  assert(
    editorialPage.status === 200 && String(editorialPage.payload).includes("Sección temporal editada"),
    "Página editorial visible en el sitio",
    `HTTP ${editorialPage.status}`,
  );

  const bannerCreate = await request(ADMIN, "/api/admin/content/banners", {
    method: "POST",
    body: {
      placement: "home", eyebrow: "Edición temporal", title: `Smoke Banner ${stamp}`,
      subtitle: "Promoción de prueba", image: "", ctaLabel: "Ver catálogo",
      ctaHref: "/catalogo", sortOrder: 99, active: true,
    },
  });
  const bannerId = bannerCreate.payload?.id;
  assert(bannerCreate.status === 201 && bannerId, "Crear banner");
  scheduleDelete(`/api/admin/content/banners/${bannerId}`);

  const testimonialCreate = await request(ADMIN, "/api/admin/content/testimonials", {
    method: "POST",
    body: {
      name: `Cliente Smoke ${stamp}`, location: "Lima",
      quote: "La fragancia llegó en excelente estado.", rating: 5,
      image: "", sortOrder: 99, active: true,
    },
  });
  const testimonialId = testimonialCreate.payload?.id;
  assert(testimonialCreate.status === 201 && testimonialId, "Crear testimonio");
  scheduleDelete(`/api/admin/content/testimonials/${testimonialId}`);

  const publicContent = await request(SITE, "/api/site");
  assert(
    publicContent.status === 200 && publicContent.payload?.banners?.some((item) => item.id === bannerId),
    "Banner visible en la API pública",
  );
  assert(
    publicContent.payload?.testimonials?.some((item) => item.id === testimonialId),
    "Testimonio visible en la API pública",
  );

  /* Configuración: borrador y descarte, sin alterar lo publicado */
  const settingsRead = await request(ADMIN, "/api/admin/content/settings");
  const settings = settingsRead.payload?.data;
  const settingsDraft = await request(ADMIN, "/api/admin/content/settings", {
    method: "PUT",
    body: { ...settings, theme: { ...settings.theme, announcement: settings.theme.announcement } },
  });
  assert(settingsDraft.status === 200, "Guardar borrador de configuración");
  const settingsDiscard = await request(ADMIN, "/api/admin/content/settings/discard-draft", { method: "POST" });
  assert(settingsDiscard.status === 200, "Descartar borrador de configuración");

  /* Vista previa firmada */
  const previewLink = await request(ADMIN, "/api/admin/content/preview-link", { method: "POST" });
  assert(
    previewLink.status === 200 && typeof previewLink.payload?.url === "string" && previewLink.payload.url.includes("preview?token="),
    "Generar enlace de vista previa",
  );
  const previewPage = await request(SITE, new URL(previewLink.payload.url).pathname + new URL(previewLink.payload.url).search);
  assert(previewPage.status === 200, "Servir sitio en modo vista previa");

  /* Usuarios */
  const userCreate = await request(ADMIN, "/api/admin/users", {
    method: "POST",
    body: { name: "Usuario Smoke", email: `smoke-${stamp}@example.com`, password: "Prueba-segura-123", role: "editor", active: true },
  });
  const userId = userCreate.payload?.id;
  assert(userCreate.status === 201 && userId, "Crear usuario");
  scheduleDelete(`/api/admin/users/${userId}`);

  const userUpdate = await request(ADMIN, `/api/admin/users/${userId}`, {
    method: "PUT",
    body: { name: "Usuario Smoke Editado", role: "viewer", active: true },
  });
  assert(userUpdate.status === 200, "Editar usuario");

  const userReset = await request(ADMIN, `/api/admin/users/${userId}/reset-password`, {
    method: "POST",
    body: {},
  });
  assert(userReset.status === 200 && typeof userReset.payload?.password === "string", "Restablecer contraseña de usuario");

  /* Multimedia: subir y borrar una copia WebP */
  const mediaDir = path.resolve("apps/site/public/media/products");
  const files = (await fs.readdir(mediaDir)).filter((file) => file.endsWith(".webp"));
  assert(files.length > 0, "Hay imágenes de catálogo para probar multimedia");
  const buffer = await fs.readFile(path.join(mediaDir, files[0]));
  const form = new FormData();
  form.append("file", new Blob([buffer], { type: "image/webp" }), `smoke-${stamp}.webp`);
  const mediaUpload = await request(ADMIN, "/api/admin/media", { method: "POST", body: form });
  const mediaId = mediaUpload.payload?.media?.id;
  assert(mediaUpload.status === 201 && mediaId, "Subir imagen a multimedia");
  scheduleDelete(`/api/admin/media/${mediaId}`);
  assert(mediaUpload.payload?.media?.url?.startsWith("/uploads/"), "Imagen servida desde /uploads");

  const mediaDelete = await request(ADMIN, `/api/admin/media/${mediaId}`, { method: "DELETE" });
  assert(mediaDelete.status === 200, "Eliminar imagen de multimedia");
  cleanup.pop();
}

try {
  await main();
} catch (error) {
  console.error("\nPrueba interrumpida:", error.message);
  process.exitCode = 1;
} finally {
  if (pendingOrderId) {
    try {
      const response = await request(ADMIN, `/api/admin/orders/${pendingOrderId}/status`, {
        method: "PATCH",
        body: { status: "cancelled" },
      });
      if (response.status !== 200) {
        console.error(`No se pudo restaurar el stock del pedido temporal (${response.status})`);
        process.exitCode = 1;
        cleanup.splice(cleanup.indexOf(`/api/admin/orders/${pendingOrderId}`), 1);
      }
    } catch (error) {
      console.error(`No se pudo restaurar el stock del pedido temporal (${error.message})`);
      process.exitCode = 1;
      cleanup.splice(cleanup.indexOf(`/api/admin/orders/${pendingOrderId}`), 1);
    }
  }
  for (const pathname of cleanup.reverse()) {
    try {
      const response = await request(ADMIN, pathname, { method: "DELETE" });
      if (response.status !== 200 && response.status !== 404) {
        console.error(`Limpieza pendiente: ${pathname} (${response.status})`);
        process.exitCode = 1;
      }
    } catch (error) {
      console.error(`Limpieza pendiente: ${pathname} (${error.message})`);
      process.exitCode = 1;
    }
  }
  const failed = results.filter((item) => !item.ok);
  console.log(`\n${results.length - failed.length}/${results.length} comprobaciones correctas.`);
  if (failed.length > 0) process.exitCode = 1;
}
