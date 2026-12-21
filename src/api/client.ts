import type { TokenResponse } from './types';

const configuredApiBase = process.env.NEXT_PUBLIC_API_URL;

if (!configuredApiBase) {
  throw new Error('Thiếu cấu hình NEXT_PUBLIC_API_URL.');
}

export const API_BASE: string = configuredApiBase;

export function assetUrl(url: string | null | undefined): string {
  if (!url) return '';
  return /^https?:\/\//.test(url) ? url : `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
}

const ACCESS_KEY = 'kasio.access';
const REFRESH_KEY = 'kasio.refresh';

export const tokenStore = {
  get access(): string | null {
    return localStorage.getItem(ACCESS_KEY);
  },
  get refresh(): string | null {
    return localStorage.getItem(REFRESH_KEY);
  },
  set(tokens: TokenResponse): void {
    localStorage.setItem(ACCESS_KEY, tokens.accessToken);
    localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
  },
  clear(): void {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

export type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly fields?: FieldErrors;
  readonly retryAfterSeconds?: number;

  constructor(
    status: number,
    message: string,
    code?: string,
    fields?: FieldErrors,
    retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

type ErrorPayload = {
  title?: string;
  detail?: string;
  message?: string;
  code?: string;
  errors?: FieldErrors;
  retryAfterSeconds?: number;
};

async function toError(response: Response): Promise<ApiError> {
  let payload: ErrorPayload | null = null;

  try {
    payload = (await response.json()) as ErrorPayload;
  } catch {
    payload = null;
  }

  const message =
    payload?.detail ??
    payload?.title ??
    payload?.message ??
    `Yêu cầu thất bại (HTTP ${response.status}).`;

  return new ApiError(
    response.status,
    message,
    payload?.code,
    payload?.errors,
    payload?.retryAfterSeconds,
  );
}

let refreshInFlight: Promise<boolean> | null = null;

async function refreshSession(): Promise<boolean> {
  const refreshToken = tokenStore.refresh;

  if (!refreshToken) {
    return false;
  }

  refreshInFlight ??= (async () => {
    const response = await fetch(`${API_BASE}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      return false;
    }

    tokenStore.set((await response.json()) as TokenResponse);
    return true;
  })().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
}

async function send(path: string, init: RequestInit, authenticated: boolean): Promise<Response> {
  const headers = new Headers(init.headers);

  if (
    init.body !== undefined &&
    !(init.body instanceof FormData) &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json');
  }

  const access = tokenStore.access;

  if (authenticated && access) {
    headers.set('Authorization', `Bearer ${access}`);
  }

  return fetch(`${API_BASE}${path}`, { ...init, headers });
}

async function refreshAfterUnauthorized(): Promise<boolean> {
  if (!tokenStore.refresh) {
    tokenStore.clear();
    window.dispatchEvent(new Event('kasio:session-expired'));
    return false;
  }

  const refreshed = await refreshSession();

  if (!refreshed) {
    tokenStore.clear();
    window.dispatchEvent(new Event('kasio:session-expired'));
  }

  return refreshed;
}

export async function api<T>(
  path: string,
  init: RequestInit = {},
  options: { auth?: boolean } = {},
): Promise<T> {
  const authenticated = options.auth ?? true;
  let response = await send(path, init, authenticated);

  if (response.status === 401 && authenticated) {
    const refreshed = await refreshAfterUnauthorized();

    if (refreshed) {
      response = await send(path, init, authenticated);
    }
  }

  if (!response.ok) {
    throw await toError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export function fieldError(fields: FieldErrors | undefined, name: string): string | undefined {
  if (!fields) {
    return undefined;
  }

  const key = Object.keys(fields).find(
    (candidate) => candidate === name || candidate.endsWith(`.${name}`),
  );

  return key ? fields[key]?.[0] : undefined;
}

export function messageOf(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }

  if (error instanceof Error && !(error instanceof TypeError) && error.message) {
    return error.message;
  }

  return 'Không kết nối được máy chủ. Vui lòng thử lại sau.';
}

export async function downloadAuthenticated(path: string, fallbackName: string): Promise<void> {
  let response = await send(path, {}, true);

  if (response.status === 401) {
    const refreshed = await refreshAfterUnauthorized();
    if (refreshed) {
      response = await send(path, {}, true);
    }
  }

  if (!response.ok) {
    throw await toError(response);
  }

  const blob = await response.blob();
  const disposition = response.headers.get('Content-Disposition') ?? '';
  const match = /filename\*?=(?:UTF-8''|")?([^";]+)/i.exec(disposition);
  const fileName = match?.[1] ? decodeURIComponent(match[1].replace(/"/g, '')) : fallbackName;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
