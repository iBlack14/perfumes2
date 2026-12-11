import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../env";

const TTL_MS = 10 * 60 * 1000;

/** Token de vista previa para contenido en borrador (sin cookies cruzadas). */
export function createPreviewToken(): string {
  const expires = Date.now() + TTL_MS;
  const signature = createHmac("sha256", env.PREVIEW_SECRET)
    .update(String(expires))
    .digest("base64url");
  return `${expires}.${signature}`;
}

export function verifyPreviewToken(token: string | undefined): boolean {
  if (!token) return false;
  const [expiresRaw, signature] = token.split(".");
  if (!expiresRaw || !signature) return false;
  const expires = Number(expiresRaw);
  if (!Number.isFinite(expires) || expires < Date.now()) return false;
  const expected = createHmac("sha256", env.PREVIEW_SECRET)
    .update(expiresRaw)
    .digest("base64url");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
