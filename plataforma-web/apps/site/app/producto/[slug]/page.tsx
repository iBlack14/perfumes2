import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { getProduct, getSitePayload } from "@/lib/api";
import { formatPrice, GENDER_LABELS, productMeta } from "@/lib/format";
import { ProductGallery } from "@/components/product-gallery";
import { ProductPurchase } from "@/components/product-purchase";
import { ProductCard } from "@/components/product-card";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getProduct(slug);
  if (!data) return { title: "Producto no encontrado" };
  const { product } = data;
  const description =
    product.seoDescription || product.description.slice(0, 300) || `${product.name} de ${product.brand.name}`;
  return {
    title: product.seoTitle || `${product.name} · ${product.brand.name}`,
    description,
    alternates: { canonical: `/producto/${product.slug}` },
    openGraph: {
      type: "website",
      title: product.name,
      description,
      images: product.images.length > 0 ? [{ url: product.images[0] }] : undefined,
    },
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const data = await getProduct(slug);
  if (!data) notFound();

  const { product, related } = data;
  const { settings } = await getSitePayload();
  const price = product.priceCents ?? product.variants[0]?.priceCents ?? null;

  const specs = [
    ["Marca", product.brand.name],
    ["Género", GENDER_LABELS[product.gender] ?? product.gender],
    ["Familia", product.family],
    ["Concentración", product.concentration],
    ["Tamaño", product.sizeMl ? `${product.sizeMl} ml` : ""],
    ["Código", product.sku && !product.sku.match(/^\d{1,6}$/) ? product.sku : ""],
  ].filter(([, value]) => Boolean(value));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    brand: { "@type": "Brand", name: product.brand.name },
    image: product.images,
    description: product.seoDescription || product.description,
    sku: product.sku,
    category: product.category?.name,
    offers:
      price !== null
        ? {
            "@type": "Offer",
            priceCurrency: "PEN",
            price: (price / 100).toFixed(2),
            availability:
              product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            seller: { "@type": "Organization", name: settings.brand.name },
          }
        : undefined,
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <div className="shell pt-6">
        <nav className="flex flex-wrap items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-muted">
          <Link href="/" className="hover:text-ink">
            Inicio
          </Link>
          <ChevronRight className="h-3 w-3" strokeWidth={1.5} />
          <Link href="/catalogo" className="hover:text-ink">
            Catálogo
          </Link>
          <ChevronRight className="h-3 w-3" strokeWidth={1.5} />
          <span className="text-ink/70">{product.brand.name}</span>
        </nav>
      </div>

      <section className="shell grid gap-8 pb-16 pt-6 md:pb-24 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-10 lg:pb-16 lg:pt-5 xl:gap-14">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <ProductGallery images={product.images} name={product.name} />
        </div>

        <div>
          <Link
            href={`/catalogo?marca=${encodeURIComponent(product.brand.slug)}`}
            className="link-line text-[10.5px] font-semibold uppercase tracking-[0.2em] text-muted"
          >
            {product.brand.name}
          </Link>

          <h1 className="product-page-title display-lg mt-3 lg:mt-2">{product.name}</h1>

          <p className="mt-2 text-[11px] uppercase tracking-[0.16em] text-muted">
            {productMeta(product) || "Perfumería"}
          </p>

          <div className="mt-5 border-y border-line py-5 lg:mt-4 lg:py-4">
            <ProductPurchase product={product} />
          </div>

          <div className="mt-6 lg:mt-5">
            <h2 className="micro text-muted">Sobre esta fragancia</h2>
            <p className="mt-2 whitespace-pre-line text-[13.5px] leading-relaxed text-ink-soft lg:text-[13px]">
              {product.description}
            </p>
          </div>

          {specs.length > 0 ? (
            <dl className="mt-8 border-t border-line">
              {specs.map(([label, value]) => (
                <div key={label} className="flex items-baseline justify-between gap-6 border-b border-line py-2.5">
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">{label}</dt>
                  <dd className="text-right text-[12.5px]">{value}</dd>
                </div>
              ))}
            </dl>
          ) : null}

          {product.decantAvailable ? (
            <p className="mt-6 border border-line bg-surface-deep/40 p-4 text-[11.5px] leading-relaxed text-ink-soft">
              <span className="font-semibold">Decants disponibles.</span> Si prefieres probar antes de
              comprar el frasco completo, consúltanos por presentaciones de 2, 3, 5 y 10 ml.
            </p>
          ) : null}
        </div>
      </section>

      {related.length > 0 ? (
        <section className="border-t border-line">
          <div className="shell section-pad">
            <div className="flex items-end justify-between gap-4">
              <div>
                <span className="eyebrow">También te puede hablar</span>
                <h2 className="display-md mt-4">Fragancias cercanas.</h2>
              </div>
              <Link href="/catalogo" className="link-line text-[10px] font-semibold uppercase tracking-[0.16em]">
                Ver catálogo
              </Link>
            </div>
            <div className="mt-9 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 lg:grid-cols-4">
              {related.map((item, index) => (
                <ProductCard key={item.id} product={item} index={index} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="border-t border-line bg-surface-deep/30">
        <div className="shell flex flex-col items-start justify-between gap-5 py-10 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="relative h-14 w-14 overflow-hidden rounded-full border border-line bg-surface">
              {product.images[0] ? (
                <Image
                  src={product.images[0]}
                  alt=""
                  fill
                  sizes="56px"
                  className="object-contain p-1.5 mix-blend-multiply"
                />
              ) : null}
            </div>
            <div>
              <p className="font-display text-lg tracking-tight">¿Dudas entre esta y otra?</p>
              <p className="text-[11.5px] text-muted">Te ayudamos a elegir según tu piel y tu clima.</p>
            </div>
          </div>
          <Link href={`/contacto?producto=${encodeURIComponent(product.slug)}`} className="btn btn-ghost">
            Pedir asesoría
          </Link>
        </div>
      </section>
    </div>
  );
}
