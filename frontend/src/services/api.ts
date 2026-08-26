export class ApiError extends Error {
  status: number;
  payload: unknown;
  constructor(status: number, message: string, payload?: unknown) {
    super(message);
    this.status = status;
    this.payload = payload;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...init
    });
  } catch {
    throw new ApiError(0, 'Cannot reach TrustGraph backend. Is it running on port 4000?');
  }
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    let payload: unknown = null;
    try {
      const body = (await res.json()) as { error?: string; message?: string; evaluation?: unknown };
      payload = body;
      message = body.error ?? body.message ?? message;
    } catch {
      /* keep default */
    }
    throw new ApiError(res.status, message, payload);
  }
  return (await res.json()) as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body ?? {}) }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PUT', body: JSON.stringify(body ?? {}) })
};
