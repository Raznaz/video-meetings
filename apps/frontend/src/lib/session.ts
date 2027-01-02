import type { TokenPair } from './api';

export const ACCESS_COOKIE = 'access_token';
export const REFRESH_COOKIE = 'refresh_token';

const base = {
  httpOnly: true,
  sameSite: 'lax',
  path: '/',
  secure: process.env.NODE_ENV === 'production',
} as const;

export function sessionCookies({ accessToken, refreshToken }: TokenPair) {
  return [
    // живёт меньше токена (15 минут): просроченный токен в API не уходит
    { ...base, name: ACCESS_COOKIE, value: accessToken, maxAge: 14 * 60 },
    {
      ...base,
      name: REFRESH_COOKIE,
      value: refreshToken,
      maxAge: 30 * 24 * 60 * 60,
    },
  ];
}
