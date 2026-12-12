"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import { InstagramIcon } from "@/components/social-icons";
import { useCart } from "@/lib/cart";
import type { SiteSettings } from "@atelier/shared";
import clsx from "clsx";

export function SiteHeader({ settings }: { settings: SiteSettings }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { count, hydrated } = useCart();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const nav = settings.navigation ?? [];

  return (
    <>
      {settings.theme.announcement ? (
        <div className="bg-ink text-surface">
          <div className="shell flex items-center justify-center gap-2 py-2.5 text-center">
            <span className="h-1 w-1 rounded-full bg-accent" aria-hidden />
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-surface/85">
              {settings.theme.announcement}
            </p>
          </div>
        </div>
      ) : null}

      <header
        className={clsx(
          "sticky top-0 z-50 border-b transition-[background-color,border-color,backdrop-filter] duration-300",
          scrolled
            ? "border-line bg-surface/88 backdrop-blur-md"
            : "border-transparent bg-surface/60 backdrop-blur-sm",
        )}
      >
        <div className="shell grid grid-cols-[1fr_auto_1fr] items-center gap-4 py-4 md:py-5 lg:py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="-ml-2 inline-flex h-10 w-10 items-center justify-center lg:hidden"
              aria-label="Abrir menú"
              aria-expanded={open}
            >
              <Menu className="h-5 w-5" strokeWidth={1.5} />
            </button>
            <Link
              href="/"
              className="group flex h-[58px] w-[58px] items-center justify-center lg:h-[68px] lg:w-[68px]"
              aria-label={settings.brand.name}
            >
              <Image
                src={settings.brand.logo || "/oasis-perfum.webp"}
                alt={settings.brand.name || "Oasis Perfúm"}
                width={68}
                height={68}
                priority
                className="h-full w-full object-contain"
              />
            </Link>
          </div>

          <nav className="hidden items-center gap-5 lg:gap-7 xl:gap-8 lg:flex" aria-label="Navegación principal">
            {nav.map((item) => {
              const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={clsx(
                    "link-line text-[10.5px] font-semibold uppercase tracking-[0.2em] transition-colors",
                    active ? "text-ink" : "text-ink/60 hover:text-ink",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center justify-end gap-1.5 md:gap-2">
            <Link
              href="/catalogo"
              className="inline-flex h-10 w-10 items-center justify-center text-ink/70 transition-colors hover:text-ink"
              aria-label="Buscar en el catálogo"
            >
              <Search className="h-[18px] w-[18px]" strokeWidth={1.5} />
            </Link>
            <Link
              href="/carrito"
              className="relative inline-flex h-10 items-center gap-2 px-2 text-ink/80 transition-colors hover:text-ink"
              aria-label={`Carrito${hydrated && count > 0 ? `, ${count} productos` : ""}`}
            >
              <ShoppingBag className="h-[19px] w-[19px]" strokeWidth={1.5} />
              <span className="hidden text-[10.5px] font-semibold uppercase tracking-[0.18em] sm:inline">
                Carrito
              </span>
              {hydrated && count > 0 ? (
                <span className="absolute -right-1 top-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
                  {count}
                </span>
              ) : null}
            </Link>
          </div>
        </div>
      </header>

      <div
        className={clsx(
          "fixed inset-0 z-[70] transition-[opacity,visibility] duration-500 lg:hidden",
          open ? "visible opacity-100" : "invisible opacity-0",
        )}
        aria-hidden={!open}
      >
        <button
          type="button"
          className="absolute inset-0 bg-ink/35 backdrop-blur-[2px]"
          onClick={() => setOpen(false)}
          aria-label="Cerrar menú"
          tabIndex={open ? 0 : -1}
        />
        <div
          className={clsx(
            "absolute inset-y-0 left-0 flex w-[88%] max-w-sm flex-col bg-surface shadow-2xl transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
            open ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <div className="flex items-center justify-between border-b border-line px-6 py-5">
            <Image
              src={settings.brand.logo || "/oasis-perfum.webp"}
              alt={settings.brand.name || "Oasis Perfúm"}
              width={64}
              height={64}
              className="h-16 w-16 object-contain"
            />
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex h-10 w-10 items-center justify-center"
              aria-label="Cerrar menú"
            >
              <X className="h-5 w-5" strokeWidth={1.5} />
            </button>
          </div>

          <nav className="flex flex-col px-6 py-4" aria-label="Navegación móvil">
            {nav.map((item, index) => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-baseline justify-between border-b border-line py-5"
                onClick={() => setOpen(false)}
              >
                <span className="font-display text-3xl tracking-tight">{item.label}</span>
                <span className="micro text-muted">0{index + 1}</span>
              </Link>
            ))}
            <Link
              href="/carrito"
              className="group flex items-baseline justify-between border-b border-line py-5"
              onClick={() => setOpen(false)}
            >
              <span className="font-display text-3xl tracking-tight">Carrito</span>
              <span className="micro text-muted">{hydrated ? count : 0}</span>
            </Link>
          </nav>

          <div className="mt-auto space-y-5 px-6 pb-8 pt-4">
            {settings.contact.whatsapp || settings.contact.email ? (
              <div className="space-y-1.5">
                <p className="micro text-muted">Contacto</p>
                {settings.contact.whatsapp ? (
                  <p className="text-sm">{settings.contact.whatsapp}</p>
                ) : null}
                {settings.contact.email ? <p className="text-sm">{settings.contact.email}</p> : null}
              </div>
            ) : null}

            <div className="flex items-center gap-4">
              {settings.social.instagram ? (
                <a
                  href={settings.social.instagram}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex h-10 w-10 items-center justify-center border border-line"
                  aria-label="Instagram"
                >
                  <InstagramIcon className="h-4 w-4" />
                </a>
              ) : null}
              <span className="micro text-muted">{settings.brand.tagline}</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
