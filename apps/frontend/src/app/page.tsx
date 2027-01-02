import { io } from 'next/cache';
import { Suspense } from 'react';
import { MeetingList, MeetingTime } from './meeting-list';
import { getMockMeetings } from './mock-meetings';

export default function Home() {
  return (
    <>
      <header className="border-b border-foreground/10">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-4 py-3">
          <span className="font-semibold">Video Meetings</span>
          <div className="flex items-center gap-2 text-sm">
            <span>Анна К.</span>
            <span
              aria-hidden="true"
              className="flex size-8 items-center justify-center rounded-full bg-foreground text-background"
            >
              А
            </span>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold tracking-tight">Мои встречи</h1>
          {/* формы создания встречи пока нет */}
          <button
            type="button"
            disabled
            className="rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background disabled:cursor-not-allowed disabled:opacity-50"
          >
            + Новая встреча
          </button>
        </div>
        <Suspense
          fallback={<p className="text-foreground/60">Загружаем встречи…</p>}
        >
          <Meetings />
        </Suspense>
      </main>
    </>
  );
}

async function Meetings() {
  // «сейчас» берётся на каждый запрос, а не замораживается при сборке
  await io();
  const now = new Date();
  const meetings = getMockMeetings(now).sort((a, b) =>
    a.startsAt.localeCompare(b.startsAt),
  );

  if (meetings.length === 0) {
    return <p className="text-foreground/60">Встреч пока нет</p>;
  }

  const isPast = (startsAt: string) => new Date(startsAt) < now;
  const past = meetings.filter((m) => isPast(m.startsAt)).reverse();
  const [next, ...upcoming] = meetings.filter((m) => !isPast(m.startsAt));

  return (
    <>
      {next && (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium text-foreground/60">Ближайшая</h2>
          <div className="flex flex-col gap-2 rounded-xl border border-foreground/20 bg-foreground/5 p-6 wrap-anywhere">
            <h3 className="text-xl font-semibold">{next.title}</h3>
            <MeetingTime startsAt={next.startsAt} />
            {next.description && <p>{next.description}</p>}
          </div>
        </section>
      )}
      <MeetingList title="Предстоящие" meetings={upcoming} />
      <MeetingList title="Прошедшие" meetings={past} />
    </>
  );
}
