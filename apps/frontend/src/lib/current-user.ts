import { authFetch } from './auth-fetch';

export interface User {
  id: string;
  email: string;
}

/** 'expired' — сессии больше нет; 'unavailable' — проверить её не удалось */
export async function getCurrentUser(): Promise<
  User | 'expired' | 'unavailable'
> {
  const response = await authFetch('/auth/me');
  if (typeof response === 'string') return response;
  return (await response.json()) as User;
}
