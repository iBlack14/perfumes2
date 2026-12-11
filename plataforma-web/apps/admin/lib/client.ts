export class ClientApiError extends Error {
  status: number;
  issues?: Array<{ path: string; message: string }>;
  constructor(status: number, message: string, issues?: Array<{ path: string; message: string }>) {
    super(message);
    this.status = status;
    this.issues = issues;
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
};

export async function apiClient<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  let body: BodyInit | undefined;

  if (options.body instanceof FormData) {
    body = options.body;
  } else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(options.body);
  }

  const response = await fetch(path, {
    method: options.method ?? "GET",
    headers,
    body,
    credentials: "include",
    signal: options.signal,
  });

  if (!response.ok) {
    let message = `Error ${response.status}`;
    let issues: Array<{ path: string; message: string }> | undefined;
    try {
      const payload = (await response.json()) as {
        message?: string;
        error?: string;
        issues?: Array<{ path: string; message: string }>;
      };
      message = payload.message || payload.error || message;
      issues = payload.issues;
    } catch {
      /* sin cuerpo */
    }
    throw new ClientApiError(response.status, message, issues);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function errorMessage(error: unknown): string {
  if (error instanceof ClientApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Ocurrió un error inesperado";
}
