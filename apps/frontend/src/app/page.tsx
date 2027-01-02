import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { authFetch } from '@/lib/auth-fetch';
import type { Meeting } from '@/lib/meetings';
import { Dashboard } from './dashboard';
import { ThemeToggle } from './theme-toggle';
import { UserMenu } from './user-menu';

const LINK = 'flex min-h-11 items-center rounded-2xl px-4';

export default function Home() {
  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <nav
        aria-label="Основная навигация"
        className="flex shrink-0 flex-wrap gap-2 border-b border-border bg-surface p-3 md:w-60 md:flex-col md:flex-nowrap md:border-r md:border-b-0 md:p-4"
      >
        <span className="flex w-full items-center px-4 py-2 font-bold">
          Video Meetings
        </span>
        <a
          href="#"
          aria-current="page"
          className={`${LINK} bg-accent-soft font-semibold text-accent-soft-foreground`}
        >
          Главная
        </a>
        <a href="#schedule" className={LINK}>
          Расписание
        </a>
      </nav>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-end gap-3 px-4 pt-4 md:px-8">
          <ThemeToggle />
          <Suspense fallback={<span className="h-8" />}>
            <UserMenu />
          </Suspense>
        </header>
        <main className="flex w-full max-w-5xl flex-col gap-6 px-4 py-6 md:px-8">
          <Suspense fallback={<p className="text-muted">Загружаем встречи…</p>}>
            <Meetings />
          </Suspense>
        </main>
      </div>
    </div>
  );
}

async function Meetings() {
  const response = await authFetch('/meetings');
  if (response === 'expired') redirect('/session-expired');
  if (response === 'unavailable') {
    return (
      <p role="alert" className="text-muted">
        Не удалось загрузить встречи. Обновите страницу.
      </p>
    );
  }
  return <Dashboard meetings={(await response.json()) as Meeting[]} />;
}
