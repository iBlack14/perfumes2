import { cookies } from "next/headers";
import type { SessionUser } from "@atelier/shared";

const API_BASE = (process.env.API_INTERNAL_URL || "http://127.0.0.1:4000").replace(/\/$/, "");

export class AdminApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function apiServer<T>(path: string, init: RequestInit = {}): Promise<T> {
  const cookie = (await cookies()).toString();
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (cookie) headers.set("cookie", cookie);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers,
      cache: "no-store",
    });
  } catch (error) {
    throw new AdminApiError(503, `No se pudo conectar con la API: ${(error as Error).message}`);
  }

  if (!response.ok) {
    let message = `Error ${response.status}`;
    try {
      const body = (await response.json()) as { message?: string; error?: string };
      message = body.message || body.error || message;
    } catch {
      /* sin cuerpo JSON */
    }
    throw new AdminApiError(response.status, message);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const data = await apiServer<{ user: SessionUser }>("/api/auth/me");
    return data.user;
  } catch {
    return null;
  }
}
