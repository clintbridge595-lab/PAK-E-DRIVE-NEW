import { Capacitor } from '@capacitor/core';

export const API_BASE_URL = String(import.meta.env.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/+$/, '');

export function resolveApiUrl(path: string): string {
  if (!API_BASE_URL) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

async function parseJsonResponse<T>(response: Response): Promise<T> {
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

function buildHeaders(bearerToken?: string | null, withJson = false): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (withJson) headers['Content-Type'] = 'application/json';
  if (bearerToken) headers.Authorization = `Bearer ${bearerToken}`;
  return headers;
}

function getFetchCredentials(): RequestCredentials {
  return API_BASE_URL ? 'omit' : 'same-origin';
}

export async function getApiJson<T>(path: string, bearerToken?: string | null): Promise<T> {
  if (Capacitor.isNativePlatform() && !API_BASE_URL) {
    throw new Error(
      'Server endpoint is not configured for offline mobile APK. Set VITE_API_BASE_URL when building the Android bundle.'
    );
  }

  const response = await fetch(resolveApiUrl(path), {
    method: 'GET',
    headers: buildHeaders(bearerToken, false),
    credentials: getFetchCredentials(),
    cache: 'no-store',
  });
  return parseJsonResponse<T>(response);
}

export async function postApiJson<T>(
  path: string,
  body: unknown,
  bearerToken?: string | null
): Promise<T> {
  if (Capacitor.isNativePlatform() && !API_BASE_URL) {
    throw new Error(
      'Server endpoint is not configured for offline mobile APK. Set VITE_API_BASE_URL when building the Android bundle to connect to the live PAK E DRIVE server.'
    );
  }

  const response = await fetch(resolveApiUrl(path), {
    method: 'POST',
    headers: buildHeaders(bearerToken, true),
    credentials: getFetchCredentials(),
    body: JSON.stringify(body),
  });
  return parseJsonResponse<T>(response);
}

export async function deleteApiJson<T>(
  path: string,
  bearerToken?: string | null
): Promise<T> {
  if (Capacitor.isNativePlatform() && !API_BASE_URL) {
    throw new Error(
      'Server endpoint is not configured for offline mobile APK. Set VITE_API_BASE_URL when building the Android bundle.'
    );
  }

  const response = await fetch(resolveApiUrl(path), {
    method: 'DELETE',
    headers: buildHeaders(bearerToken, false),
    credentials: getFetchCredentials(),
  });
  return parseJsonResponse<T>(response);
}

export async function downloadApiCsv(
  path: string,
  bearerToken: string | null,
  fallbackFilename: string
): Promise<void> {
  const response = await fetch(resolveApiUrl(path), {
    method: 'GET',
    headers: bearerToken ? { Authorization: `Bearer ${bearerToken}` } : {},
    credentials: getFetchCredentials(),
    cache: 'no-store',
  });
  if (!response.ok) {
    let message = `Could not export sheet (${response.status}).`;
    try {
      const json = (await response.json()) as { error?: string };
      if (json?.error) message = json.error;
    } catch {}
    throw new Error(message);
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fallbackFilename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
