import { translateServerMessage, tr } from '@/i18n/core';
import axios, { AxiosError } from 'axios';

export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
export const TOKEN_KEY = 'property_token';

export const api = axios.create({ baseURL: API_URL });

// ყოველ მოთხოვნას ავტომატურად ამატებს ტოკენს
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/** სერვერის შეცდომის ტექსტს აბრუნებს (სერვერი ქართულად აგზავნის, აქ არჩეულ ენაზე ითარგმნება) */
export function getErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    if (!error.response) return tr('სერვერთან დაკავშირება ვერ მოხერხდა');
    const message = (error.response.data as { message?: string })?.message;
    return message ? translateServerMessage(message) : tr('დაფიქსირდა შეცდომა');
  }
  return tr('დაფიქსირდა შეცდომა');
}

/** ობიექტს გადააქცევს query string-ად (ცარიელ მნიშვნელობებს გამოტოვებს) */
export function toQuery(params: Record<string, unknown>): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value)) {
      if (value.length) qs.set(key, value.join(','));
    } else {
      qs.set(key, String(value));
    }
  }
  return qs.toString();
}
