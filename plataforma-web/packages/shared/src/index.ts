import { z } from "zod";

/* ------------------------------------------------------------------ */
/* Primitivas                                                          */
/* ------------------------------------------------------------------ */

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Solo letras minusculas, numeros y guiones");

export const idSchema = z.string().uuid();
export const hexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Color hexadecimal invalido");
export const imageUrlSchema = z
  .string()
  .trim()
  .max(1000)
  .refine((url) => url === "" || /^\/(?:media|uploads)\/[a-zA-Z0-9/._-]+$/.test(url), {
    message: "Usa una imagen de la biblioteca o del catálogo",
  });

export const linkUrlSchema = z
  .string()
  .trim()
  .max(300)
  .refine(
    (url) =>
      url === "" ||
      (/^\/(?!\/)[^\s\\]*$/.test(url) && !url.includes("//")) ||
      /^https:\/\/[^\s]+$/i.test(url),
    { message: "Usa una ruta interna o un enlace HTTPS" },
  );

export const externalUrlSchema = z
  .string()
  .trim()
  .max(600)
  .refine((url) => url === "" || /^https:\/\/[^\s]+$/i.test(url), {
    message: "Usa un enlace HTTPS válido",
  });

export const genderSchema = z.enum(["hombre", "mujer", "unisex", "nino"]);
export type Gender = z.infer<typeof genderSchema>;

export const productStatusSchema = z.enum(["published", "draft", "archived"]);
export type ProductStatus = z.infer<typeof productStatusSchema>;

export const orderStatusSchema = z.enum(["pending", "confirmed", "shipped", "delivered", "cancelled"]);
export type OrderStatus = z.infer<typeof orderStatusSchema>;

export const paymentProviderSchema = z.enum(["coordinated", "culqi", "easypay", "other"]);
export type PaymentProvider = z.infer<typeof paymentProviderSchema>;

export const inquiryStatusSchema = z.enum(["new", "contacted", "closed"]);
export type InquiryStatus = z.infer<typeof inquiryStatusSchema>;

export const userRoleSchema = z.enum(["owner", "admin", "editor", "viewer"]);
export type UserRole = z.infer<typeof userRoleSchema>;

/* ------------------------------------------------------------------ */
/* Configuracion del sitio                                             */
/* ------------------------------------------------------------------ */

export const navItemSchema = z.object({
  label: z.string().trim().min(1).max(40),
  href: linkUrlSchema.min(1).max(200),
});

export const hourSchema = z.object({
  label: z.string().trim().min(1).max(60),
  value: z.string().trim().min(1).max(120),
});

export const settingsSchema = z.object({
  brand: z.object({
    name: z.string().trim().min(1).max(80),
    tagline: z.string().trim().max(180),
    description: z.string().trim().max(700),
    logo: imageUrlSchema,
    favicon: imageUrlSchema,
  }),
  contact: z.object({
    whatsapp: z.string().trim().max(30),
    phone: z.string().trim().max(30),
    email: z.string().trim().email().or(z.literal("")),
    address: z.string().trim().max(240),
    hours: z.array(hourSchema).max(10),
    mapUrl: externalUrlSchema,
  }),
  social: z.object({
    instagram: externalUrlSchema,
    tiktok: externalUrlSchema,
    facebook: externalUrlSchema,
    pinterest: externalUrlSchema,
  }),
  seo: z.object({
    titleTemplate: z.string().trim().min(1).max(120),
    description: z.string().trim().max(320),
    keywords: z.array(z.string().trim().min(1).max(60)).max(20),
    ogImage: imageUrlSchema,
  }),
  theme: z.object({
    displayFont: z.enum(["fraunces", "cormorant", "manrope"]),
    accent: hexColorSchema,
    surface: hexColorSchema,
    ink: hexColorSchema,
    announcement: z.string().trim().max(160),
  }),
  navigation: z.array(navItemSchema).max(10),
});

export type SiteSettings = z.infer<typeof settingsSchema>;

export const defaultSettings: SiteSettings = {
  brand: {
    name: "Oasis Perfúm",
    tagline: "Archivo olfativo contemporaneo",
    description:
      "Perfumeria de autor. Fragancias arabes y de disenador seleccionadas una a una, con asesoria personal para encontrar tu firma.",
    logo: "/oasis-perfum.webp",
    favicon: "/oasis-icon.png",
  },
  contact: {
    whatsapp: "",
    phone: "",
    email: "",
    address: "",
    hours: [],
    mapUrl: "",
  },
  social: { instagram: "", tiktok: "", facebook: "", pinterest: "" },
  seo: {
    titleTemplate: "%s | Oasis Perfúm",
    description:
      "Catalogo de perfumes arabes y de disenador en Peru. Descubre tu proxima firma olfativa con asesoria personal.",
    keywords: ["perfumes", "perfumes arabes", "perfumeria", "Lattafa", "Armaf", "Peru"],
    ogImage: "",
  },
  theme: {
    displayFont: "fraunces",
    accent: "#B08D57",
    surface: "#F1ECE3",
    ink: "#17140F",
    announcement: "Envios a todo el Peru · Asesoria personal por WhatsApp",
  },
  navigation: [
    { label: "Catalogo", href: "/catalogo" },
    { label: "Marcas", href: "/marcas" },
    { label: "Nosotros", href: "/nosotros" },
    { label: "Contacto", href: "/contacto" },
  ],
};

/* ------------------------------------------------------------------ */
/* Bloques de contenido (CMS)                                          */
/* ------------------------------------------------------------------ */

export const ctaSchema = z.object({
  label: z.string().trim().min(1).max(40),
  href: linkUrlSchema.min(1),
});

export const heroDataSchema = z.object({
  eyebrow: z.string().trim().max(80).default(""),
  title: z.string().trim().min(1).max(120),
  titleAccent: z.string().trim().max(120).default(""),
  subtitle: z.string().trim().max(400).default(""),
  image: imageUrlSchema.default(""),
  productSlug: z.string().trim().max(160).default(""),
  primaryCta: ctaSchema,
  secondaryCta: ctaSchema.optional(),
  note: z.string().trim().max(120).default(""),
});

export const marqueeDataSchema = z.object({
  items: z.array(z.string().trim().min(1).max(60)).min(1).max(20),
});

export const categoriesDataSchema = z.object({
  eyebrow: z.string().trim().max(80).default(""),
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(400).default(""),
});

export const featuredDataSchema = z.object({
  eyebrow: z.string().trim().max(80).default(""),
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(400).default(""),
  productIds: z.array(idSchema).max(12).default([]),
  limit: z.coerce.number().int().min(2).max(12).default(8),
});

export const editorialDataSchema = z.object({
  eyebrow: z.string().trim().max(80).default(""),
  title: z.string().trim().min(1).max(160),
  paragraphs: z.array(z.string().trim().min(1).max(1200)).min(1).max(8),
  image: imageUrlSchema.default(""),
  quote: z.string().trim().max(300).default(""),
  signature: z.string().trim().max(80).default(""),
});

export const bentoDataSchema = z.object({
  eyebrow: z.string().trim().max(80).default(""),
  title: z.string().trim().min(1).max(120),
  items: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(80),
        text: z.string().trim().min(1).max(240),
        icon: z.enum(["sparkles", "leaf", "shield", "truck", "compass", "gem"]).default("sparkles"),
        tone: z.enum(["light", "dark", "accent"]).default("light"),
      }),
    )
    .min(1)
    .max(6),
});

export const testimonialsDataSchema = z.object({
  eyebrow: z.string().trim().max(80).default(""),
  title: z.string().trim().min(1).max(120),
});

export const ctaSectionDataSchema = z.object({
  eyebrow: z.string().trim().max(80).default(""),
  title: z.string().trim().min(1).max(160),
  text: z.string().trim().max(500).default(""),
  buttonLabel: z.string().trim().min(1).max(50),
});

export const faqDataSchema = z.object({
  eyebrow: z.string().trim().max(80).default(""),
  title: z.string().trim().min(1).max(120),
  items: z
    .array(
      z.object({
        question: z.string().trim().min(1).max(180),
        answer: z.string().trim().min(1).max(1200),
      }),
    )
    .min(1)
    .max(12),
});

export const richTextDataSchema = z.object({
  title: z.string().trim().min(1).max(160),
  blocks: z
    .array(
      z.discriminatedUnion("type", [
        z.object({ type: z.literal("p"), text: z.string().trim().min(1).max(3000) }),
        z.object({ type: z.literal("h2"), text: z.string().trim().min(1).max(180) }),
        z.object({ type: z.literal("quote"), text: z.string().trim().min(1).max(600) }),
        z.object({ type: z.literal("image"), src: imageUrlSchema, alt: z.string().trim().max(180) }),
      ]),
    )
    .min(1)
    .max(40),
});

export const sectionDataSchemas = {
  hero: heroDataSchema,
  marquee: marqueeDataSchema,
  categories: categoriesDataSchema,
  featured: featuredDataSchema,
  editorial: editorialDataSchema,
  bento: bentoDataSchema,
  testimonials: testimonialsDataSchema,
  cta: ctaSectionDataSchema,
  faq: faqDataSchema,
  richText: richTextDataSchema,
} as const;

export type SectionType = keyof typeof sectionDataSchemas;
export const sectionTypeSchema = z.enum([
  "hero",
  "marquee",
  "categories",
  "featured",
  "editorial",
  "bento",
  "testimonials",
  "cta",
  "faq",
  "richText",
]);

export type SectionDataMap = {
  [K in SectionType]: z.infer<(typeof sectionDataSchemas)[K]>;
};

export type Section = {
  id: string;
  pageSlug: string;
  type: SectionType;
  sortOrder: number;
  visible: boolean;
  data: SectionDataMap[SectionType];
  updatedAt?: string;
};

export const sectionInputSchema = z.object({
  pageSlug: slugSchema,
  type: sectionTypeSchema,
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  visible: z.boolean().default(true),
  data: z.unknown(),
});

export type SectionInput = z.infer<typeof sectionInputSchema>;

export function parseSectionData<T extends SectionType>(type: T, data: unknown): SectionDataMap[T] {
  return sectionDataSchemas[type].parse(data) as SectionDataMap[T];
}

/* ------------------------------------------------------------------ */
/* Productos                                                           */
/* ------------------------------------------------------------------ */

export const variantInputSchema = z.object({
  id: idSchema.optional(),
  name: z.string().trim().min(1).max(80),
  sizeMl: z.coerce.number().int().min(1).max(5000).nullable().optional(),
  priceCents: z.coerce.number().int().min(0),
  stock: z.coerce.number().int().min(0),
  sku: z.string().trim().max(80),
});

export const productInputSchema = z.object({
  name: z.string().trim().min(1).max(180),
  slug: z.string().trim().max(140).optional(),
  brandId: idSchema,
  categoryId: idSchema.nullable().optional(),
  description: z.string().trim().max(6000).default(""),
  priceCents: z.coerce.number().int().min(0).nullable().optional(),
  compareAtPriceCents: z.coerce.number().int().min(0).nullable().optional(),
  stock: z.coerce.number().int().min(0).default(0),
  sku: z.string().trim().max(80).default(""),
  status: productStatusSchema.default("published"),
  featured: z.boolean().default(false),
  isNew: z.boolean().default(false),
  images: z.array(imageUrlSchema).max(10).default([]),
  gender: genderSchema.default("unisex"),
  family: z.string().trim().max(80).default(""),
  concentration: z.string().trim().max(80).default(""),
  sizeMl: z.coerce.number().int().min(1).max(5000).nullable().optional(),
  decantAvailable: z.boolean().default(false),
  seoTitle: z.string().trim().max(180).default(""),
  seoDescription: z.string().trim().max(320).default(""),
  variants: z.array(variantInputSchema).max(10).default([]),
});

export type ProductInput = z.infer<typeof productInputSchema>;

export const categoryInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  slug: z.string().trim().max(100).optional(),
  description: z.string().trim().max(600).default(""),
  image: imageUrlSchema.default(""),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  active: z.boolean().default(true),
});

export const brandInputSchema = z.object({
  name: z.string().trim().min(1).max(100),
  slug: z.string().trim().max(120).optional(),
  description: z.string().trim().max(600).default(""),
  logo: imageUrlSchema.default(""),
  featured: z.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  active: z.boolean().default(true),
});

export const bannerInputSchema = z.object({
  placement: z.enum(["home", "catalog", "product"]).default("home"),
  eyebrow: z.string().trim().max(80).default(""),
  title: z.string().trim().min(1).max(180),
  subtitle: z.string().trim().max(400).default(""),
  image: imageUrlSchema.default(""),
  ctaLabel: z.string().trim().max(50).default(""),
  ctaHref: linkUrlSchema.default(""),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  active: z.boolean().default(true),
});

export const testimonialInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  location: z.string().trim().max(80).default(""),
  quote: z.string().trim().min(1).max(600),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  image: imageUrlSchema.default(""),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  active: z.boolean().default(true),
});

/* ------------------------------------------------------------------ */
/* Pedidos y consultas                                                 */
/* ------------------------------------------------------------------ */

export const orderItemInputSchema = z.object({
  productId: idSchema,
  variantId: idSchema.nullable().optional(),
  quantity: z.coerce.number().int().min(1).max(20),
});

export const orderInputSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(30),
  email: z.string().trim().email().or(z.literal("")).default(""),
  note: z.string().trim().max(600).default(""),
  paymentProvider: paymentProviderSchema.default("coordinated"),
  paymentProviderName: z.string().trim().max(60).default(""),
  items: z.array(orderItemInputSchema).min(1).max(30),
  _gotcha: z.string().max(0).optional(),
}).superRefine((value, context) => {
  if (value.paymentProvider === "other" && value.paymentProviderName.length < 2) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["paymentProviderName"],
      message: "Indica el nombre del proveedor de pago",
    });
  }
});

export type OrderInput = z.infer<typeof orderInputSchema>;

export const inquiryInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(30),
  email: z.string().trim().email().or(z.literal("")).default(""),
  message: z.string().trim().min(5).max(2000),
  productId: idSchema.nullable().optional(),
  _gotcha: z.string().max(0).optional(),
});

export const loginInputSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(200),
});

export const forgotPasswordInputSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
});

export const resetPasswordInputSchema = z.object({
  token: z.string().min(20).max(200),
  password: z.string().min(10).max(200),
});

export const changePasswordInputSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(10).max(200),
});

export const userInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(10).max(200).optional(),
  role: userRoleSchema.default("editor"),
  active: z.boolean().default(true),
});

export const userUpdateSchema = userInputSchema.partial().extend({
  password: z.string().min(10).max(200).optional(),
});

/* ------------------------------------------------------------------ */
/* Contratos de respuesta                                              */
/* ------------------------------------------------------------------ */

export type PublicVariant = {
  id: string;
  name: string;
  sizeMl: number | null;
  priceCents: number;
  stock: number;
  sku?: string;
};

export type PublicProduct = {
  id: string;
  slug: string;
  name: string;
  brand: { id: string; name: string; slug: string };
  category: { id: string; name: string; slug: string } | null;
  description: string;
  priceCents: number | null;
  compareAtPriceCents: number | null;
  stock: number;
  sku: string;
  images: string[];
  gender: Gender;
  family: string;
  concentration: string;
  sizeMl: number | null;
  decantAvailable: boolean;
  featured: boolean;
  isNew: boolean;
  status: ProductStatus;
  variants: PublicVariant[];
  seoTitle: string;
  seoDescription: string;
  createdAt: string;
};

export type OrderLine = {
  productId: string;
  variantId: string | null;
  name: string;
  variantName: string | null;
  priceCents: number;
  quantity: number;
  image: string;
};

export type Paginated<T> = {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type SitePayload = {
  settings: SiteSettings;
  sections: Section[];
  banners: Array<{
    id: string;
    placement: string;
    eyebrow: string;
    title: string;
    subtitle: string;
    image: string;
    ctaLabel: string;
    ctaHref: string;
  }>;
  testimonials: Array<{
    id: string;
    name: string;
    location: string;
    quote: string;
    rating: number;
    image: string;
  }>;
  categories: Array<{
    id: string;
    name: string;
    slug: string;
    description: string;
    image: string;
    productCount?: number;
  }>;
  featured: PublicProduct[];
  stats: { products: number; brands: number; inStock: number };
};

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  shipped: "Enviado",
  delivered: "Entregado",
  cancelled: "Cancelado",
};

export const INQUIRY_STATUS_LABELS: Record<InquiryStatus, string> = {
  new: "Nueva",
  contacted: "Contactada",
  closed: "Cerrada",
};

export const ROLE_LABELS: Record<UserRole, string> = {
  owner: "Propietario",
  admin: "Administrador",
  editor: "Editor",
  viewer: "Solo lectura",
};
