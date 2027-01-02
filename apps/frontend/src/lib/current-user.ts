import { cookies } from 'next/headers';
import { apiFetch } from './api';
import { ACCESS_COOKIE, REFRESH_COOKIE } from './session';

export interface User {
  id: string;
  email: string;
}

/** 'expired' — сессии больше нет; 'unavailable' — проверить её не удалось */
export async function getCurrentUser(): Promise<
  User | 'expired' | 'unavailable'
> {
  const store = await cookies();
  const access = store.get(ACCESS_COOKIE)?.value;
  // без access, но с refresh: proxy не смог обновить пару, сессия ещё жива
  if (!access) {
    return store.has(REFRESH_COOKIE) ? 'unavailable' : 'expired';
  }

  try {
    const response = await apiFetch('/auth/me', {
      headers: { Authorization: `Bearer ${access}` },
    });
    if (response.status === 401) return 'expired';
    if (!response.ok) return 'unavailable';
    return (await response.json()) as User;
  } catch {
    return 'unavailable';
  }
}
