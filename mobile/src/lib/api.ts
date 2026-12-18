/**
 * სერვერთან კავშირი (იგივე API, რასაც ვებსაიტი იყენებს).
 * შეცდომის ტექსტი სერვერიდან ქართულად მოდის და აქ არჩეულ ენაზე ითარგმნება.
 */
import { API_URL } from './config';
import { translateServerMessage, tr } from '@/i18n/core';

let token: string | null = null;
export const setApiToken = (value: string | null) => {
  token = value;
};

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

type Query = Record<string, string | number | boolean | undefined | null | (string | number)[]>;

export function toQuery(params: Query): string {
  const parts = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0))
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(Array.isArray(v) ? v.join(',') : String(v))}`);
  return parts.length ? `?${parts.join('&')}` : '';
}

interface Options {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Query;
}

export async function api<T>(path: string, { method = 'GET', body, query }: Options = {}): Promise<T> {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  // Render-ის უფასო სერვერი "იღვიძებს" ~50 წამში - ამიტომ ლოდინის დრო დიდია
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 70_000);

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}${query ? toQuery(query) : ''}`, {
      method,
      headers,
      body: body ? (isForm ? (body as FormData) : JSON.stringify(body)) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(tr('სერვერთან დაკავშირება ვერ მოხერხდა'), 0);
  } finally {
    clearTimeout(timer);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = (data as { message?: string }).message;
    // შეტყობინების გარეშე პასუხი (მაგ. Render იღვიძებს და HTML-ს აბრუნებს) - კოდს ვაჩვენებთ
    throw new ApiError(message ? translateServerMessage(message) : `${tr('დაფიქსირდა შეცდომა')} (${res.status})`, res.status);
  }
  return data as T;
}

export const errorMessage = (err: unknown) => (err instanceof Error ? err.message : tr('დაფიქსირდა შეცდომა'));
