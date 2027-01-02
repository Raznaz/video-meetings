import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/current-user';
import { ACCESS_COOKIE, REFRESH_COOKIE } from '@/lib/session';

// Сюда ведёт страница, получившая 401: сама она удалить cookie не может.
// Сессия проверяется заново, чтобы чужая ссылка никого не разлогинила.
// redirect() даёт относительный Location: request.url подставил бы localhost.
export async function GET() {
  if ((await getCurrentUser()) !== 'expired') redirect('/');

  const store = await cookies();
  store.delete(ACCESS_COOKIE);
  store.delete(REFRESH_COOKIE);
  redirect('/login');
}
