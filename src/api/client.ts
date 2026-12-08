import type { TokenResponse } from './types';

const configuredApiBase = process.env.NEXT_PUBLIC_API_URL;

if (!configuredApiBase) {
  throw new Error('Thiếu NEXT_PUBLIC_API_URL. Tạo Kasio-UI/.env từ .env.example.');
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

  constructor(status: number, message: string, code?: string, fields?: FieldErrors) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

type ErrorPayload = {
  title?: string;
  detail?: string;
  code?: string;
  errors?: FieldErrors;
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
    `Yêu cầu thất bại (HTTP ${response.status}).`;

  return new ApiError(response.status, message, payload?.code, payload?.errors);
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

export async function api<T>(
  path: string,
  init: RequestInit = {},
  options: { auth?: boolean } = {},
): Promise<T> {
  const authenticated = options.auth ?? true;
  let response = await send(path, init, authenticated);

  if (response.status === 401 && authenticated && tokenStore.refresh) {
    const refreshed = await refreshSession();

    if (refreshed) {
      response = await send(path, init, authenticated);
    } else {
      tokenStore.clear();
      window.dispatchEvent(new Event('kasio:session-expired'));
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
  return error instanceof ApiError
    ? error.message
    : 'Không kết nối được máy chủ. Kiểm tra API đang chạy ở cổng 5080.';
}
