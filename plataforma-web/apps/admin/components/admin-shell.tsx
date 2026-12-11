"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  FileText,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  MessageSquare,
  Megaphone,
  Package,
  Quote,
  ScrollText,
  Settings,
  ShoppingBag,
  Tag,
  Users,
  X,
} from "lucide-react";
import type { SessionUser } from "@atelier/shared";
import { ROLE_LABELS } from "@atelier/shared";
import clsx from "clsx";

type NavItem = { href: string; label: string; icon: typeof LayoutDashboard; exact?: boolean };

const NAV: Array<{ group: string; items: NavItem[] }> = [
  {
    group: "Operación",
    items: [
      { href: "/", label: "Panel", icon: LayoutDashboard, exact: true },
      { href: "/pedidos", label: "Pedidos", icon: ShoppingBag },
      { href: "/consultas", label: "Consultas", icon: MessageSquare },
    ],
  },
  {
    group: "Catálogo",
    items: [
      { href: "/productos", label: "Productos", icon: Package },
      { href: "/marcas", label: "Marcas", icon: Tag },
      { href: "/categorias", label: "Categorías", icon: Layers },
    ],
  },
  {
    group: "Contenido",
    items: [
      { href: "/contenido", label: "Secciones", icon: LayoutTemplate },
      { href: "/paginas", label: "Páginas", icon: FileText },
      { href: "/banners", label: "Banners", icon: Megaphone },
      { href: "/testimonios", label: "Testimonios", icon: Quote },
      { href: "/multimedia", label: "Multimedia", icon: ImageIcon },
      { href: "/configuracion", label: "Configuración", icon: Settings },
    ],
  },
  {
    group: "Sistema",
    items: [
      { href: "/usuarios", label: "Usuarios", icon: Users },
      { href: "/actividad", label: "Actividad", icon: ScrollText },
    ],
  },
];

export function AdminShell({ user, children }: { user: SessionUser; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const canManageSystem = user.role === "owner" || user.role === "admin";
  const canManageSettings = user.role === "owner" || user.role === "admin";

  const isActive = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);

  async function logout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="border-b border-white/10 px-5 py-5">
        <Link href="/" className="flex items-center gap-3">
          <span className="shrink-0 bg-surface p-1">
            <Image src="/oasis-perfum.webp" alt="Oasis Perfúm" width={48} height={48} className="h-12 w-12 object-contain" />
          </span>
          <span>
            <span className="block font-display text-sm text-white">Oasis Perfúm</span>
            <span className="mt-1 block text-[8px] uppercase tracking-[0.25em] text-white/40">Panel administrativo</span>
          </span>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto py-4">
        {NAV.map((section) => {
          const items = section.items.filter((item) => {
            if (section.group === "Sistema" && !canManageSystem) return false;
            if (item.href === "/configuracion" && !canManageSettings) return false;
            return true;
          });
          if (items.length === 0) return null;
          return (
            <div key={section.group} className="mb-4">
              <p className="px-5 pb-1.5 text-[8px] font-bold uppercase tracking-[0.24em] text-white/30">
                {section.group}
              </p>
              {items.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    data-active={isActive(item) ? "true" : "false"}
                    className="sidebar-link"
                  >
                    <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        <a
          href={process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}
          target="_blank"
          rel="noreferrer"
          className="mb-3 flex items-center justify-between gap-2 border border-white/15 px-3 py-2 text-[9.5px] uppercase tracking-[0.14em] text-white/60 transition-colors hover:border-white/40 hover:text-white"
        >
          Ver sitio
          <ArrowUpRight className="h-3 w-3" />
        </a>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[12px] text-white/90">{user.name}</p>
            <p className="truncate text-[9px] uppercase tracking-[0.14em] text-white/35">
              {ROLE_LABELS[user.role]}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            disabled={loggingOut}
            className="inline-flex h-8 w-8 items-center justify-center border border-white/15 text-white/60 hover:border-white/40 hover:text-white disabled:opacity-40"
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface">
      <aside className="fixed inset-y-0 left-0 z-50 hidden w-[248px] bg-ink lg:block">{sidebar}</aside>

      <div
        className={clsx(
          "fixed inset-0 z-[70] transition-opacity lg:hidden",
          open ? "visible opacity-100" : "invisible opacity-0",
        )}
      >
        <button
          type="button"
          className="absolute inset-0 bg-ink/45"
          onClick={() => setOpen(false)}
          aria-label="Cerrar menú"
        />
        <aside
          className={clsx(
            "absolute inset-y-0 left-0 w-[270px] bg-ink transition-transform duration-300",
            open ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="absolute right-3 top-4 inline-flex h-8 w-8 items-center justify-center text-white/60"
            aria-label="Cerrar menú"
          >
            <X className="h-4 w-4" />
          </button>
          {sidebar}
        </aside>
      </div>

      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-40 flex items-center justify-between gap-4 border-b border-line bg-surface/95 px-4 py-3 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex h-9 w-9 items-center justify-center border border-line"
            aria-label="Abrir menú"
          >
            <Menu className="h-4 w-4" />
          </button>
          <Image src="/oasis-perfum.webp" alt="Oasis Perfúm" width={42} height={42} className="h-[42px] w-[42px] object-contain" />
          <a
            href={process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 w-9 items-center justify-center border border-line"
            aria-label="Ver sitio"
          >
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
