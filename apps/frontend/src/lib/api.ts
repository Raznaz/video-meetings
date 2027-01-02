const API_URL = process.env.API_URL ?? 'http://localhost:3001';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

/** Запрос к backend; вызывается только на сервере Next */
export function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  return fetch(`${API_URL}${path}`, { cache: 'no-store', ...init });
}

export const jsonPost = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});
