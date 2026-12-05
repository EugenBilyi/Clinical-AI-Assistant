import type { ApiErrorBody } from "@/lib/api/types";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly fieldErrors: Record<string, string> = {},
  ) {
    super(message);
  }
}

async function parseError(response: Response): Promise<ApiError> {
  let body: ApiErrorBody = {};
  try {
    body = await response.json();
  } catch {
    return new ApiError(response.status, "network_error", "Request failed");
  }

  const fieldErrors: Record<string, string> = {};
  for (const detail of body.detail ?? []) {
    const field = detail.loc.at(-1)?.toString();
    if (field) fieldErrors[field] = detail.msg;
  }

  return new ApiError(
    response.status,
    body.code ?? (response.status === 422 ? "validation_error" : "request_error"),
    body.message ?? body.detail?.[0]?.msg ?? "Request failed",
    fieldErrors,
  );
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(path, {
    ...options,
    credentials: "include",
    cache: "no-store",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) throw await parseError(response);
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const apiMutation = <T>(
  path: string,
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  body?: unknown,
) =>
  api<T>(path, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
