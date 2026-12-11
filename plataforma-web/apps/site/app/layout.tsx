import type { Metadata } from "next";
import { unstable_rethrow } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { Fraunces, Manrope, Cormorant_Garamond } from "next/font/google";
import { defaultSettings, type SitePayload } from "@atelier/shared";
import { getSitePayload } from "@/lib/api";
import { CartProvider } from "@/lib/cart";
import { SmoothScroll } from "@/components/smooth-scroll";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-cormorant",
  display: "swap",
});

const FALLBACK: SitePayload = {
  settings: defaultSettings,
  sections: [],
  banners: [],
  testimonials: [],
  categories: [],
  featured: [],
  stats: { products: 0, brands: 0, inStock: 0 },
};

async function safeSite(): Promise<SitePayload> {
  try {
    const payload = await getSitePayload();
    return {
      ...payload,
      settings: {
        ...payload.settings,
        brand: {
          ...payload.settings.brand,
          logo: payload.settings.brand.logo || "/oasis-perfum.webp",
          favicon: payload.settings.brand.favicon || "/oasis-icon.png",
        },
      },
    };
  } catch (error) {
    unstable_rethrow(error);
    console.error("[site] no se pudo cargar la configuracion", error);
    return FALLBACK;
  }
}

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await safeSite();
  const title = `${settings.brand.name} · ${settings.brand.tagline}`;
  const template = settings.seo.titleTemplate.includes("%s")
    ? settings.seo.titleTemplate
    : `%s | ${settings.brand.name}`;

  return {
    metadataBase: new URL(siteUrl),
    title: { default: title, template },
    description: settings.seo.description,
    keywords: settings.seo.keywords,
    applicationName: settings.brand.name,
    icons: { icon: settings.brand.favicon || "/icon.png", apple: settings.brand.favicon || "/icon.png" },
    openGraph: {
      type: "website",
      locale: "es_PE",
      siteName: settings.brand.name,
      title,
      description: settings.seo.description,
      url: siteUrl,
      images: settings.seo.ogImage ? [{ url: settings.seo.ogImage }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: settings.seo.description,
      images: settings.seo.ogImage ? [settings.seo.ogImage] : undefined,
    },
    robots: { index: true, follow: true },
    alternates: { canonical: "/" },
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { settings } = await safeSite();

  const displayFont =
    settings.theme.displayFont === "cormorant"
      ? "var(--font-cormorant)"
      : settings.theme.displayFont === "manrope"
        ? "var(--font-manrope)"
        : "var(--font-fraunces)";

  const themeStyle = {
    "--accent": settings.theme.accent,
    "--surface": settings.theme.surface,
    "--ink": settings.theme.ink,
    "--font-display": displayFont,
  } as CSSProperties;

  return (
    <html lang="es-PE" style={themeStyle} suppressHydrationWarning>
      <body className={`${fraunces.variable} ${manrope.variable} ${cormorant.variable} grain antialiased`}>
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-ink focus:px-4 focus:py-3 focus:text-xs focus:uppercase focus:tracking-widest focus:text-surface"
        >
          Saltar al contenido
        </a>
        <CartProvider>
          <SmoothScroll />
          <SiteHeader settings={settings} />
          <main id="contenido">{children}</main>
          <SiteFooter settings={settings} />
        </CartProvider>
      </body>
    </html>
  );
}
