import { NextResponse, type NextRequest } from 'next/server';
import { getCurrentUser } from '@/lib/current-user';
import { ACCESS_COOKIE, REFRESH_COOKIE } from '@/lib/session';

// Сюда ведёт страница, получившая 401: сама она удалить cookie не может.
// Сессия проверяется заново, чтобы чужая ссылка никого не разлогинила.
export async function GET(request: NextRequest) {
  if ((await getCurrentUser()) !== 'expired') {
    return NextResponse.redirect(new URL('/', request.url));
  }
  const response = NextResponse.redirect(new URL('/login', request.url));
  response.cookies.delete(ACCESS_COOKIE);
  response.cookies.delete(REFRESH_COOKIE);
  return response;
}
