export interface ApiClientOptions {
  baseUrl?: string;
}

const DEFAULT_API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

export async function apiFetch<T>(path: string, options: RequestInit & ApiClientOptions = {}): Promise<T> {
  const baseUrl = options.baseUrl || DEFAULT_API_BASE;
  const response = await fetch(`${baseUrl}${path}`, {
    credentials: 'include',
    headers: {
      'content-type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed with ${response.status}`);
  }

  return response.json() as Promise<T>;
}
