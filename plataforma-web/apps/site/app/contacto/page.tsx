import type { Metadata } from "next";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { InstagramIcon } from "@/components/social-icons";
import { getProduct, getSitePayload } from "@/lib/api";
import { ContactForm } from "@/components/contact-form";
import { whatsappLink } from "@/lib/format";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export const metadata: Metadata = {
  title: "Contacto",
  description: "Escríbenos para recibir asesoría personalizada sobre perfumería árabe y de diseñador.",
  alternates: { canonical: "/contacto" },
};

export default async function ContactPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const slug = Array.isArray(params.producto) ? params.producto[0] : params.producto;
  const [payload, productData] = await Promise.all([
    getSitePayload(),
    slug ? getProduct(slug).catch(() => null) : Promise.resolve(null),
  ]);
  const { settings } = payload;
  const product = productData?.product;

  const hasChannels =
    Boolean(settings.contact.whatsapp) ||
    Boolean(settings.contact.phone) ||
    Boolean(settings.contact.email) ||
    Boolean(settings.contact.address);

  return (
    <>
      <section className="border-b border-line">
        <div className="shell pb-10 pt-12 md:pb-14 md:pt-16">
          <span className="eyebrow">Contacto</span>
          <div className="mt-5 grid gap-6 md:grid-cols-[1.2fr_0.8fr] md:items-end">
            <h1 className="display-lg max-w-[14ch]">
              Hablemos de tu <span className="italic-accent">firma.</span>
            </h1>
            <p className="lede md:pb-1">
              Cuéntanos qué te gusta o qué buscas. Te respondemos con opciones concretas, no con un
              catálogo infinito.
            </p>
          </div>
        </div>
      </section>

      <section className="shell grid gap-12 py-12 md:py-16 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-7">
          {product ? (
            <div className="mb-6 flex items-center justify-between gap-4 border border-line bg-surface-deep/30 px-4 py-3">
              <p className="text-[11px] uppercase tracking-[0.14em] text-muted">Consultando por</p>
              <p className="text-right font-display text-lg tracking-tight">{product.name}</p>
            </div>
          ) : null}
          <ContactForm productId={product?.id} productName={product?.name} />
        </div>

        <aside className="lg:col-span-4 lg:col-start-9">
          <h2 className="micro text-muted">Canales directos</h2>

          {hasChannels ? (
            <ul className="mt-4 space-y-4 text-sm">
              {settings.contact.whatsapp ? (
                <li>
                  <a
                    href={whatsappLink(
                      settings.contact.whatsapp,
                      product
                        ? `Hola, me interesa ${product.name}. ¿Está disponible?`
                        : "Hola, quisiera asesoría para elegir una fragancia.",
                    )}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="group flex items-start gap-3 border-b border-line pb-4"
                  >
                    <MessageCircle className="mt-0.5 h-4 w-4 text-accent" strokeWidth={1.5} />
                    <span>
                      <span className="block text-[10px] uppercase tracking-[0.16em] text-muted">WhatsApp</span>
                      <span className="mt-1 block font-display text-lg tracking-tight group-hover:text-accent">
                        {settings.contact.whatsapp}
                      </span>
                    </span>
                  </a>
                </li>
              ) : null}

              {settings.contact.phone ? (
                <li className="flex items-start gap-3 border-b border-line pb-4">
                  <Phone className="mt-0.5 h-4 w-4 text-accent" strokeWidth={1.5} />
                  <span>
                    <span className="block text-[10px] uppercase tracking-[0.16em] text-muted">Teléfono</span>
                    <span className="mt-1 block">{settings.contact.phone}</span>
                  </span>
                </li>
              ) : null}

              {settings.contact.email ? (
                <li>
                  <a href={`mailto:${settings.contact.email}`} className="flex items-start gap-3 border-b border-line pb-4">
                    <Mail className="mt-0.5 h-4 w-4 text-accent" strokeWidth={1.5} />
                    <span>
                      <span className="block text-[10px] uppercase tracking-[0.16em] text-muted">Correo</span>
                      <span className="mt-1 block break-all">{settings.contact.email}</span>
                    </span>
                  </a>
                </li>
              ) : null}

              {settings.contact.address ? (
                <li className="flex items-start gap-3 border-b border-line pb-4">
                  <MapPin className="mt-0.5 h-4 w-4 text-accent" strokeWidth={1.5} />
                  <span>
                    <span className="block text-[10px] uppercase tracking-[0.16em] text-muted">Ubicación</span>
                    <span className="mt-1 block">{settings.contact.address}</span>
                    {settings.contact.mapUrl ? (
                      <a
                        href={settings.contact.mapUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="link-line mt-1 inline-flex text-[10px] uppercase tracking-[0.14em]"
                      >
                        Ver mapa
                      </a>
                    ) : null}
                  </span>
                </li>
              ) : null}
            </ul>
          ) : (
            <p className="mt-4 border border-line bg-surface-deep/30 p-4 text-sm leading-relaxed text-ink-soft">
              Estamos configurando nuestros canales directos. Mientras tanto, usa el formulario y te
              responderemos a la brevedad.
            </p>
          )}

          {settings.contact.hours.length > 0 ? (
            <div className="mt-8">
              <h3 className="flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-muted">
                <Clock className="h-3.5 w-3.5" strokeWidth={1.5} /> Horario
              </h3>
              <ul className="mt-3 space-y-2 text-[12px] text-ink-soft">
                {settings.contact.hours.map((hour) => (
                  <li key={`${hour.label}-${hour.value}`} className="flex justify-between gap-4 border-b border-line pb-2">
                    <span>{hour.label}</span>
                    <span className="text-right text-muted">{hour.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {settings.social.instagram ? (
            <div className="mt-8">
              <h3 className="text-[10px] uppercase tracking-[0.16em] text-muted">Redes</h3>
              <a
                href={settings.social.instagram}
                target="_blank"
                rel="noreferrer noopener"
                className="mt-3 inline-flex items-center gap-2 border border-line px-4 py-3 text-[11px] uppercase tracking-[0.14em] transition-colors hover:border-ink/40"
              >
                <InstagramIcon className="h-4 w-4" />
                Instagram
              </a>
            </div>
          ) : null}

          <div className="mt-10 border-t border-line pt-6">
            <p className="font-display text-xl leading-snug tracking-tight">
              “Un perfume no se elige con los ojos. Se elige con la memoria.”
            </p>
            <p className="mt-2 text-[10px] uppercase tracking-[0.18em] text-muted">{settings.brand.name}</p>
          </div>
        </aside>
      </section>
    </>
  );
}
