'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { apiFetch, jsonPost, type TokenPair } from '@/lib/api';
import { ACCESS_COOKIE, REFRESH_COOKIE, sessionCookies } from '@/lib/session';

export type AuthState = { error?: string };

const ERRORS: Record<number, string> = {
  400: 'Проверьте email и пароль',
  401: 'Неверный email или пароль',
  409: 'Этот email уже зарегистрирован',
};
const UNAVAILABLE = 'Сервер недоступен, попробуйте позже';

export async function login(_state: AuthState, data: FormData) {
  return authenticate('/auth/login', data);
}

export async function register(_state: AuthState, data: FormData) {
  return authenticate('/auth/register', data);
}

async function authenticate(path: string, data: FormData): Promise<AuthState> {
  let tokens: TokenPair;
  try {
    const response = await apiFetch(
      path,
      jsonPost({ email: data.get('email'), password: data.get('password') }),
    );
    if (!response.ok) {
      return { error: ERRORS[response.status] ?? UNAVAILABLE };
    }
    tokens = (await response.json()) as TokenPair;
  } catch {
    return { error: UNAVAILABLE };
  }

  const store = await cookies();
  for (const cookie of sessionCookies(tokens)) store.set(cookie);
  redirect('/');
}

// в API нет logout: refresh-токен только забывается на этой стороне
export async function logout() {
  const store = await cookies();
  store.delete(ACCESS_COOKIE);
  store.delete(REFRESH_COOKIE);
  redirect('/login');
}
