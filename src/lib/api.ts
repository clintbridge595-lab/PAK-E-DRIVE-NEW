import { Capacitor } from '@capacitor/core';

export const API_BASE_URL = String(import.meta.env.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/+$/, '');

export function resolveApiUrl(path: string): string {
  if (!API_BASE_URL) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export async function postApiJson<T>(path: string, body: unknown): Promise<T> {
  if (Capacitor.isNativePlatform() && !API_BASE_URL) {
    throw new Error(
      'AI server endpoint is not configured for offline mobile APK. Set VITE_API_BASE_URL when building the Android bundle to connect to the live PAK E DRIVE server.'
    );
  }

  const response = await fetch(resolveApiUrl(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    throw new Error(
      response.ok
        ? 'Unexpected non-JSON response from server.'
        : `Server returned status ${response.status}. Please try again.`
    );
  }

  const data = (await response.json()) as T & { error?: string };
  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status}).`);
  }

  return data;
}
