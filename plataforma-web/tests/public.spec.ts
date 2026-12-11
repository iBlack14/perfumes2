import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";

test("portada y catálogo se renderizan desde la API", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator("body")).toContainText("Perfumería");

  await page.goto("/catalogo");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator("body")).toContainText("fragancia", { ignoreCase: true });
});

test("ficha, carrito y formulario de contacto cargan sin errores", async ({ page }) => {
  await page.goto("/producto/212-men-nyc-21me");
  await expect(page.locator("h1")).toBeVisible();

  await page.goto("/carrito");
  await expect(page.locator("body")).toBeVisible();

  await page.goto("/contacto");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator("form")).toBeVisible();
});

test("panel privado redirige a login sin sesión", async ({ page }) => {
  await page.goto("http://127.0.0.1:3001/productos");
  await expect(page).toHaveURL(/\/login\?next=%2Fproductos/);
  await expect(page.getByRole("button", { name: "Ingresar al panel" })).toBeVisible();
});

test("el propietario inicia sesión y accede al catálogo del panel", async ({ page }) => {
  let env = "";
  try {
    env = readFileSync(path.resolve(".env"), "utf8");
  } catch {
    test.skip(true, "Sin .env local");
    return;
  }
  const get = (key: string) =>
    env.split(/\r?\n/).find((line) => line.startsWith(`${key}=`))?.slice(key.length + 1).trim() ?? "";
  const email = get("SEED_ADMIN_EMAIL");
  const password = get("SEED_ADMIN_PASSWORD");
  test.skip(!email || !password, "Faltan credenciales iniciales");

  // localhost coincide con el Origin autorizado de la configuración local.
  await page.goto("http://localhost:3001/login");
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Ingresar al panel" }).click();
  await expect(page).toHaveURL("http://localhost:3001/");
  await page.goto("http://localhost:3001/productos");
  await expect(page).toHaveURL("http://localhost:3001/productos");
  await expect(page.getByRole("heading", { name: "Productos" })).toBeVisible();
});
