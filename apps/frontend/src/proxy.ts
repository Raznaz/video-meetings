import { NextResponse, type NextRequest } from 'next/server';
import { apiFetch, jsonPost, type TokenPair } from '@/lib/api';
import { ACCESS_COOKIE, REFRESH_COOKIE, sessionCookies } from '@/lib/session';

const GUEST_PAGES = ['/login', '/register'];

type RefreshResult = { tokens: TokenPair } | 'rejected' | 'unavailable';

// API считает повторный refresh с тем же токеном кражей и отзывает всю сессию,
// поэтому параллельные запросы делят одно обращение. Работает в одном процессе.
const inFlight = new Map<string, Promise<RefreshResult>>();

function refreshOnce(refreshToken: string) {
  let result = inFlight.get(refreshToken);
  if (!result) {
    result = requestTokens(refreshToken);
    inFlight.set(refreshToken, result);
    void result.then((value) => {
      // запоздавшие запросы со старым токеном ещё получат ту же пару
      const ttl = value === 'unavailable' ? 0 : 10_000;
      setTimeout(() => inFlight.delete(refreshToken), ttl);
    });
  }
  return result;
}

async function requestTokens(refreshToken: string): Promise<RefreshResult> {
  try {
    const response = await apiFetch(
      '/auth/refresh',
      jsonPost({ refreshToken }),
    );
    if (response.status === 400 || response.status === 401) return 'rejected';
    if (!response.ok) return 'unavailable';
    return { tokens: (await response.json()) as TokenPair };
  } catch {
    return 'unavailable';
  }
}

export async function proxy(request: NextRequest) {
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
  const result = !access && refresh ? await refreshOnce(refresh) : undefined;

  let hasSession = Boolean(access || refresh);
  if (result === 'rejected') {
    hasSession = false;
    request.cookies.delete(REFRESH_COOKIE);
  }
  const issued =
    typeof result === 'object' ? sessionCookies(result.tokens) : [];
  // страница, которая рендерится этим же запросом, должна видеть новые токены
  for (const { name, value } of issued) request.cookies.set(name, value);

  const isGuestPage = GUEST_PAGES.includes(request.nextUrl.pathname);
  let response: NextResponse;
  // Server Actions (POST) сами решают, куда вести: чужие редиректы им мешают,
  // но обновлённые токены нужны и им
  const isNavigation = request.method === 'GET' || request.method === 'HEAD';
  if (isNavigation && !hasSession && !isGuestPage) {
    response = NextResponse.redirect(new URL('/login', request.url));
  } else if (isNavigation && hasSession && isGuestPage) {
    response = NextResponse.redirect(new URL('/', request.url));
  } else {
    response = NextResponse.next({ request: { headers: request.headers } });
  }

  for (const cookie of issued) response.cookies.set(cookie);
  if (result === 'rejected') {
    response.cookies.delete(ACCESS_COOKIE);
    response.cookies.delete(REFRESH_COOKIE);
  }
  return response;
}

export const config = {
  // без статики Next и файлов из public/
  matcher: ['/((?!_next/|.*\\.\\w+$).*)'],
};
