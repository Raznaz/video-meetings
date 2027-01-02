import { cookies } from 'next/headers';
import { apiFetch } from './api';
import { ACCESS_COOKIE, REFRESH_COOKIE } from './session';

/** Запрос от имени пользователя; 'expired' и 'unavailable' как у getCurrentUser */
export async function authFetch(
  path: string,
  init?: RequestInit,
): Promise<Response | 'expired' | 'unavailable'> {
  const store = await cookies();
  const access = store.get(ACCESS_COOKIE)?.value;
  // без access, но с refresh: proxy не смог обновить пару, сессия ещё жива
  if (!access) {
    return store.has(REFRESH_COOKIE) ? 'unavailable' : 'expired';
  }

  try {
    const headers = new Headers(init?.headers);
    headers.set('Authorization', `Bearer ${access}`);
    const response = await apiFetch(path, { ...init, headers });
    if (response.status === 401) return 'expired';
    return response.ok ? response : 'unavailable';
  } catch {
    return 'unavailable';
  }
}
