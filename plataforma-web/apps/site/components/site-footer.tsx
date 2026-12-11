import Link from "next/link";
import Image from "next/image";
import { Mail, MapPin, Phone } from "lucide-react";
import { InstagramIcon } from "@/components/social-icons";
import type { SiteSettings } from "@atelier/shared";
import { whatsappLink } from "@/lib/format";

export function SiteFooter({ settings }: { settings: SiteSettings }) {
  const year = new Date().getFullYear();
  const socials = [
    ["Instagram", settings.social.instagram],
    ["TikTok", settings.social.tiktok],
    ["Facebook", settings.social.facebook],
    ["Pinterest", settings.social.pinterest],
  ].filter(([, url]) => Boolean(url)) as Array<[string, string]>;

  const hasContact =
    Boolean(settings.contact.whatsapp) ||
    Boolean(settings.contact.phone) ||
    Boolean(settings.contact.email) ||
    Boolean(settings.contact.address);

  return (
    <footer className="border-t border-line bg-surface">
      <div className="shell py-14 md:py-20">
        <div className="grid gap-12 md:grid-cols-[1.4fr_0.7fr_0.9fr]">
          <div className="space-y-5">
            <Image
              src={settings.brand.logo || "/oasis-perfum.webp"}
              alt={settings.brand.name || "Oasis Perfúm"}
              width={112}
              height={112}
              className="h-28 w-28 object-contain"
            />
            <p className="max-w-sm text-sm leading-relaxed text-ink-soft">{settings.brand.description}</p>
            {socials.length > 0 ? (
              <div className="flex flex-wrap gap-x-5 gap-y-2 pt-2">
                {socials.map(([label, url]) => (
                  <a
                    key={label}
                    href={url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="link-line text-[11px] font-semibold uppercase tracking-[0.16em] text-ink/70 hover:text-ink"
                  >
                    {label}
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          <nav aria-label="Enlaces del sitio" className="space-y-3">
            <p className="micro text-muted">Explorar</p>
            {settings.navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="block text-sm text-ink-soft transition-colors hover:text-ink"
              >
                {item.label}
              </Link>
            ))}
            <Link href="/carrito" className="block text-sm text-ink-soft transition-colors hover:text-ink">
              Carrito
            </Link>
          </nav>

          <div className="space-y-3">
            <p className="micro text-muted">Contacto</p>
            {hasContact ? (
              <ul className="space-y-3 text-sm text-ink-soft">
                {settings.contact.whatsapp ? (
                  <li>
                    <a
                      href={whatsappLink(settings.contact.whatsapp, "Hola, quisiera asesoría sobre una fragancia.")}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="link-line inline-flex items-center gap-2"
                    >
                      <Phone className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {settings.contact.whatsapp}
                    </a>
                  </li>
                ) : null}
                {settings.contact.phone ? (
                  <li className="inline-flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5" strokeWidth={1.5} />
                    {settings.contact.phone}
                  </li>
                ) : null}
                {settings.contact.email ? (
                  <li>
                    <a href={`mailto:${settings.contact.email}`} className="link-line inline-flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {settings.contact.email}
                    </a>
                  </li>
                ) : null}
                {settings.contact.address ? (
                  <li className="inline-flex items-start gap-2">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                    <span>{settings.contact.address}</span>
                  </li>
                ) : null}
              </ul>
            ) : (
              <p className="max-w-xs text-sm leading-relaxed text-muted">
                Escríbenos desde la página de contacto y te responderemos con disponibilidad y asesoría.
              </p>
            )}

            {settings.contact.hours.length > 0 ? (
              <ul className="space-y-1 pt-2 text-xs text-muted">
                {settings.contact.hours.map((hour) => (
                  <li key={`${hour.label}-${hour.value}`} className="flex justify-between gap-4">
                    <span>{hour.label}</span>
                    <span>{hour.value}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-line pt-6 text-[10.5px] uppercase tracking-[0.14em] text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {settings.brand.name}. Todos los derechos reservados.
          </p>
          <p className="flex items-center gap-2">
            <InstagramIcon className="h-3 w-3" />
            {settings.brand.tagline}
          </p>
        </div>
      </div>

      <div className="overflow-hidden border-t border-line">
        <p
          className="shell select-none whitespace-nowrap py-6 font-display text-[clamp(4rem,10vw,9rem)] uppercase leading-[0.8] tracking-[0.06em] text-ink/[0.055]"
          aria-hidden
        >
          {settings.brand.name}
        </p>
      </div>
    </footer>
  );
}
