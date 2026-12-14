// All calls to the Hirely API go through here (CI-2). While a request is waiting, a
// loading indicator shows; after 10 seconds it adds the "server is starting" message,
// and it waits up to 90 seconds before giving up (CI-7, UI-9).

export class ApiError extends Error {
  status: number;
  field?: string;
  code?: string;
  constructor(status: number, message: string, field?: string, code?: string) {
    super(message);
    this.status = status;
    this.field = field;
    this.code = code;
  }
}

type Listener = (pending: number) => void;
let pending = 0;
const listeners = new Set<Listener>();
export function onPendingChange(fn: Listener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
function setPending(delta: number) {
  pending += delta;
  listeners.forEach((fn) => fn(pending));
}

// Lets the auth layer react to an expired session or a privacy notice update.
let authHandler: ((code: string) => void) | null = null;
export function setAuthHandler(fn: (code: string) => void) {
  authHandler = fn;
}

const TIMEOUT_MS = 90_000;

export async function api<T = any>(method: string, path: string, body?: unknown): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  const init: RequestInit = { method, credentials: 'same-origin', signal: controller.signal, headers: {} };
  if (body instanceof FormData) {
    init.body = body;
  } else if (body !== undefined) {
    (init.headers as Record<string, string>)['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  setPending(1);
  try {
    let res: Response;
    try {
      res = await fetch(path, init);
    } catch {
      throw new ApiError(0, controller.signal.aborted
        ? 'The server did not answer in time. Please check your connection and try again.'
        : 'Could not reach Hirely. Please check your internet connection and try again.');
    }
    let data: any = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    if (!res.ok) {
      const message = data?.error || 'Something went wrong. Please try again.';
      const err = new ApiError(res.status, message, data?.field, data?.code);
      if ((res.status === 401 && data?.code === 'LOGIN') || (res.status === 403 && data?.code === 'PRIVACY')) {
        authHandler?.(data.code);
      }
      throw err;
    }
    return data as T;
  } finally {
    window.clearTimeout(timer);
    setPending(-1);
  }
}

export const get = <T = any>(path: string) => api<T>('GET', path);
export const post = <T = any>(path: string, body?: unknown) => api<T>('POST', path, body ?? {});
export const put = <T = any>(path: string, body?: unknown) => api<T>('PUT', path, body ?? {});
export const patch = <T = any>(path: string, body?: unknown) => api<T>('PATCH', path, body ?? {});
export const del = <T = any>(path: string) => api<T>('DELETE', path);

// Field errors for forms: show the message beside the field that caused it (UI-4).
export type FieldErrors = Record<string, string>;
export function toFieldErrors(err: unknown, fallbackField = '_form'): FieldErrors {
  if (err instanceof ApiError) return { [err.field || fallbackField]: err.message };
  return { [fallbackField]: 'Something went wrong. Please try again.' };
}
