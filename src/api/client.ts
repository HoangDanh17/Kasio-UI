const configuredApiBase = process.env.NEXT_PUBLIC_API_URL ?? '';

export const API_BASE: string = configuredApiBase.replace(/\/+$/, '');

export function assetUrl(url: string | null | undefined): string {
  if (!url) return '';
  return /^https?:\/\//.test(url) ? url : `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
}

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

  const fieldMessages = payload?.errors
    ? Object.values(payload.errors).flat().filter((value): value is string => Boolean(value))
    : [];
  const message =
    payload?.detail ??
    fieldMessages[0] ??
    payload?.message ??
    (payload?.title && payload.title !== 'One or more validation errors occurred.'
      ? payload.title
      : undefined) ??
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
  refreshInFlight ??= (async () => {
    try {
      const response = await fetch(`${API_BASE}/api/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });
      return response.ok;
    } catch {
      return false;
    }
  })().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
}

async function send(path: string, init: RequestInit): Promise<Response> {
  const headers = new Headers(init.headers);

  if (
    init.body !== undefined &&
    !(init.body instanceof FormData) &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json');
  }

  return fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });
}

async function refreshAfterUnauthorized(): Promise<boolean> {
  const refreshed = await refreshSession();

  if (!refreshed) {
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
  let response = await send(path, init);

  if (response.status === 401 && authenticated) {
    const refreshed = await refreshAfterUnauthorized();

    if (refreshed) {
      response = await send(path, init);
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

async function saveFileResponse(response: Response, fallbackName: string): Promise<void> {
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

export async function downloadAuthenticated(path: string, fallbackName: string): Promise<void> {
  let response = await send(path, {});

  if (response.status === 401) {
    const refreshed = await refreshAfterUnauthorized();
    if (refreshed) {
      response = await send(path, {});
    }
  }

  await saveFileResponse(response, fallbackName);
}

export async function downloadPublic(path: string, fallbackName: string): Promise<void> {
  const response = await fetch(`${API_BASE}${path}`, { credentials: 'include' });
  await saveFileResponse(response, fallbackName);
}
