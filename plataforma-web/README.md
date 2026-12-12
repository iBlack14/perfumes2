# Atelier Web Platform · Oasis Perfúm

Monorepo de tienda/catálogo con **sitio público**, **panel privado**, **API** y **base de datos compartida**. La instancia incluida es Oasis Perfúm: 715 perfumes, 78 marcas, 3 categorías y contenido editorial administrable. La base técnica (`@atelier/*`) puede reutilizarse; el branding, los textos iniciales y la importación del catálogo son propios de esta instancia.

## Arquitectura

| Componente | Carpeta | Local | Responsabilidad |
| --- | --- | --- | --- |
| Sitio | `apps/site` | `http://localhost:3000` | Catálogo, ficha, carrito, pedidos, contacto, páginas CMS, SEO |
| Panel | `apps/admin` | `http://localhost:3001` | Catálogo, secciones, ajustes, multimedia, pedidos, usuarios y auditoría |
| API | `apps/api` | `http://127.0.0.1:4000` | Autenticación, validación, operaciones y archivos |
| Datos | `packages/db` | PGlite local / PostgreSQL servidor | Esquema Drizzle, migraciones, seed y conexión |
| Contratos | `packages/shared` | — | Esquemas de entrada y tipos compartidos |

Las apps Next.js hacen proxy de `/api/*` y `/uploads/*` hacia la API interna. En producción el panel y el sitio van en subdominios distintos; **la API no necesita un puerto público**. Los datos editables están en la base de datos; los archivos nuevos se guardan en `apps/api/uploads` (volumen persistente en Compose). Las fotos del catálogo importado están en `apps/site/public/media/products`.

## Requisitos locales

- Node.js 20.19 o superior compatible, pnpm 10.34.9.
- No se necesita Docker ni PostgreSQL para desarrollar: la API usa PGlite si `DATABASE_URL` está vacío.
- Para las pruebas de navegador: `pnpm exec playwright install chromium`.
- Para informes de Lighthouse se usa la versión 12.8.2, compatible con Node 20. Se puede indicar el ejecutable de Chrome mediante `CHROME_PATH`.

## Instalación inicial

1. Desde `plataforma-web`, copia `.env.example` a `.env` y cambia **`PREVIEW_SECRET`** y **`SEED_ADMIN_PASSWORD`** por valores únicos. No publiques `.env`. Verifica `SITE_ORIGIN`, `ADMIN_ORIGIN` y `ALLOWED_ORIGINS` para tus URLs reales.
2. Ejecuta `pnpm install`.
3. El catálogo inicial está incluido en `packages/db/seed/products.json` y sus 691 imágenes WebP en `apps/site/public/media/products`; no hace falta una carpeta externa para preparar la tienda.
4. Ejecuta `pnpm db:generate`, `pnpm db:migrate` y **solo en una base nueva** `pnpm seed`.
5. Ejecuta `pnpm dev`. Sitio en 3000, panel en 3001 y API en 4000.
6. Entra en `/login` con `SEED_ADMIN_EMAIL` y la contraseña de `.env`. Configura contacto, redes y SEO desde el panel.

> **Cuidado:** `pnpm seed` **borra y vuelve a crear** el contenido de todas las tablas, incluidos pedidos, usuarios y ajustes. No lo ejecutes en una instalación en uso. En producción está bloqueado salvo `SEED_ALLOW_PROD=1`; aun así exige confirmación humana y respaldo previo. La API aplica migraciones al arrancar, sin hacer seed automáticamente.

PGlite es para desarrollo **con un único proceso que escribe**. Para migrar o sembrar, detén primero la API; no abras otro proceso apuntando a la misma carpeta PGlite. En servidor usa PostgreSQL real mediante `DATABASE_URL`.

`pnpm import:catalog` queda disponible para volver a generar el seed desde los archivos originales del catálogo, si se tienen a mano en la carpeta superior `catalogo-fragnifique`.

## Uso del panel

- **Productos:** nombre, marca, categoría, precio en céntimos, stock, estado, galería, SEO y variantes/decants. Un precio vacío significa “Consultar”; no es un precio ficticio.
- **Marcas y categorías:** CRUD, visibilidad y orden. No se pueden borrar si tienen productos.
- **Secciones:** añade, edita, oculta, reordena y publica bloques de portada o de una página editorial. Las secciones nuevas se crean publicadas; las ya existentes admiten borrador y publicación. El enlace de vista previa firmado dura 10 minutos y muestra el borrador de la **portada**.
- **Páginas:** crea páginas editoriales; cada una se renderiza en `/<slug>` si está publicada y tiene secciones. `/nosotros` tiene una ruta propia. No uses slugs reservados para rutas del sistema.
- **Banners y testimonios:** CRUD y visibilidad. Los banners con ubicación “Portada” se renderizan allí; las otras ubicaciones están modeladas, pero todavía no tienen renderizador público.
- **Configuración:** marca, contacto, menú, redes, SEO y colores con borrador/publicación. WhatsApp permanece oculto hasta introducir el número real; el dato del catálogo original era provisional.
- **Multimedia:** subida validada (JPG/PNG/WebP/AVIF, 12 MB), conversión a WebP y biblioteca.
- **Pedidos/consultas:** llegan desde la API pública y se persisten; el carrito registra un pedido antes de ofrecer coordinación por WhatsApp. No hay pasarela de pago ni liquidación automática: pago y envío se acuerdan fuera de la web. Cancelar un pedido repone stock.
- **Usuarios/actividad:** roles propietario, administrador, editor y lector; contraseñas hasheadas, sesiones revocables y registro de acciones.

Cambios publicados aparecen sin reconstrucción, sujetos a la revalidación de datos (aprox. 30–60 segundos). El panel no se indexa.

## Verificaciones

Con los tres servicios en marcha:

```text
pnpm typecheck
pnpm build
pnpm test:built-api
pnpm test
pnpm test:api
pnpm lighthouse
```

`pnpm test` cubre desktop y móvil en Chromium. `pnpm test:built-api` arranca la API compilada contra una base PGlite temporal y comprueba su healthcheck; ejecútalo después de `pnpm build`. `pnpm test:api` crea y elimina datos temporales para probar CRUD, pedidos, consultas, archivos, usuario, páginas, banners, testimonios, borradores y vista previa; requiere `.env` y la contraseña inicial, y puede chocar con los límites de login si se ejecuta repetidamente. Los informes Lighthouse quedan en `reports/lighthouse/`; audita preferiblemente **build de producción**, porque el servidor de desarrollo distorsiona la puntuación.

## Producción (guía; requiere validación en tu servidor)

1. Prepara PostgreSQL, DNS para `tienda.tudominio.com` y `admin.tudominio.com`, HTTPS y un servidor con Node 20 o Docker Compose. Se proporcionan `Dockerfile`, `compose.yaml` y `deploy/nginx.conf.example`. **Docker y Nginx no están instalados en el equipo de desarrollo, por lo que esas configuraciones no se han ejecutado aquí.**
2. Configura `.env` con URLs HTTPS públicas, `ALLOWED_ORIGINS` limitado exactamente a esas URLs, `PREVIEW_SECRET` aleatorio, `SEED_ADMIN_PASSWORD` fuerte y SMTP real para recuperación de contraseñas. Define `POSTGRES_PASSWORD` fuera del control de versiones (usa contraseña segura que pueda codificarse en una URI). En Compose la API escucha en `0.0.0.0` solo dentro de la red Docker.
3. Conserva `apps/site/public/media/products` y `packages/db/seed/products.json` antes de construir la imagen. La importación inicial depende del catálogo original; **no se reconstruye automáticamente** en un despliegue vacío.
4. Construye con `docker compose build api` y arranca con `docker compose up -d`. La primera vez, con base vacía y sin tráfico de clientes, ejecuta intencionadamente el seed con `SEED_ALLOW_PROD=1` y `pnpm --filter @atelier/db seed` dentro del contenedor API; **nunca lo repitas** después de que haya contenido real. El seed no reemplaza las migraciones.
5. Instala la configuración Nginx de ejemplo en el **host**, adapta dominios/certificados y habilita la renovación de TLS. Mantén el puerto de PostgreSQL y la API sin exponer a internet.
6. Comprueba `/api/health`, inicio de sesión, alta/edición de producto, imágenes, pedido y consulta en ambas apps antes de abrir el sitio.

### Respaldos

- Mantén copias programadas de **PostgreSQL** (por ejemplo, `pg_dump` + pruebas periódicas de restauración), del volumen `uploads` y de las imágenes en `apps/site/public/media/products`. Cifra y conserva copias fuera del servidor.
- “Descargar respaldo JSON” en Actividad es una **exportación parcial de contenido** (ajustes, secciones, páginas, banners, testimonios, marcas, categorías, productos), **no** un respaldo íntegro ni un mecanismo de restauración; no incluye pedidos, sesiones, variantes ni archivos binarios.
- Antes de una migración/upgrade: haz respaldo de DB y archivos, verifica en staging y ten un plan de reversión. No uses `seed` como restauración.

## Límites conocidos

- No hay datos reales de dirección, correo comercial, WhatsApp o redes: deben introducirse desde Configuración.
- No hay pasarela de pagos, cálculo de envío, gestión de clientes tipo CRM ni importador genérico para otras industrias. La arquitectura y el editor son reutilizables; cada vertical requiere adaptar modelos y diseño.
- El preview firmado muestra la portada y sus secciones en borrador; otras páginas y el tema global no se previsualizan de forma íntegra.
- Los banners `catalog`/`product` están guardados, pero el sitio solo renderiza los de `home`.
- El límite de solicitudes en memoria es por proceso; para varias réplicas hace falta un almacén compartido. El respaldo JSON no sustituye backups operativos.
- Antes de afirmar disponibilidad de producción faltan pruebas en el servidor real: Docker/Nginx/PostgreSQL/SMTP/TLS, backups restaurables y un informe Lighthouse sobre build servido con tráfico representativo.
