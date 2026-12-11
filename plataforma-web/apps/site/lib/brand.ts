/** Updates public copy left by the original Fragnifique seed. */
export function replaceLegacyBrand<T>(value: T): T {
  if (typeof value === "string") return value.replaceAll("Fragnifique", "Oasis Perfúm") as T;
  if (Array.isArray(value)) return value.map(replaceLegacyBrand) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, nested]) => [key, replaceLegacyBrand(nested)]),
    ) as T;
  }
  return value;
}
