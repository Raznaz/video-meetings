import { Button } from '@heroui/react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/current-user';
import { logout } from './auth-actions';

export async function UserMenu() {
  const user = await getCurrentUser();
  if (user === 'expired') redirect('/session-expired');

  return (
    <div className="flex min-w-0 items-center gap-3 text-sm">
      {user === 'unavailable' ? (
        <span className="text-foreground/60">Профиль недоступен</span>
      ) : (
        <>
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground text-background uppercase"
          >
            {user.email[0]}
          </span>
          <span className="truncate">{user.email}</span>
        </>
      )}
      <form action={logout}>
        <Button type="submit" size="sm" variant="outline">
          Выйти
        </Button>
      </form>
    </div>
  );
}
