export function formatPrice(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return "Consultar precio";
  return new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency: "PEN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function formatPriceShort(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return "Consultar";
  return new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency: "PEN",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

export function formatDate(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("es-PE", { dateStyle: "medium" }).format(date);
}

export const GENDER_LABELS: Record<string, string> = {
  hombre: "Hombre",
  mujer: "Mujer",
  unisex: "Unisex",
  nino: "Niño",
};

export function productMeta(product: {
  concentration: string;
  sizeMl: number | null;
  family: string;
}): string {
  return [product.concentration, product.sizeMl ? `${product.sizeMl} ml` : "", product.family]
    .filter(Boolean)
    .join(" · ");
}

export function whatsappLink(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
