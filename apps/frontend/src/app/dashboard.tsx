'use client';

import { Button, Input, Spinner } from '@heroui/react';
import { useState, useSyncExternalStore, useTransition } from 'react';
import type { Meeting } from '@/lib/meetings';
import { startMeetingNow } from './meeting-actions';
import {
  ErrorAlert,
  MeetingReadyDialog,
  NewMeetingDialog,
} from './meeting-dialogs';
import { formatDateTime, MeetingList } from './meeting-list';

const MINUTE = 60_000;
// длительности у встречи нет: считаем её идущей час после начала
const ONGOING = 60 * MINUTE;

const subscribe = (notify: () => void) => {
  const timer = setInterval(notify, 15_000);
  return () => clearInterval(timer);
};
const currentMinute = () => Math.floor(Date.now() / MINUTE) * MINUTE;

const relative = new Intl.RelativeTimeFormat('ru-RU');
const dayTitle = new Intl.DateTimeFormat('ru-RU', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});
const weekday = new Intl.DateTimeFormat('ru-RU', { weekday: 'short' });
const time = new Intl.DateTimeFormat('ru-RU', {
  hour: '2-digit',
  minute: '2-digit',
});

// дни по календарю, а не полные сутки: с вечера субботы до утра понедельника два
function calendarDays(from: number, to: number) {
  const midnight = (value: number) => new Date(value).setHours(0, 0, 0, 0);
  // round: в сутках перевода часов не 24 часа
  return Math.round((midnight(to) - midnight(from)) / (24 * 60 * MINUTE));
}

function countdown(startsAt: number, now: number) {
  // now округлён вниз до минуты: начавшееся в эту минуту уже идёт
  if (startsAt - now < MINUTE) return 'Идёт сейчас';
  const minutes = Math.round((startsAt - now) / MINUTE);
  const text =
    minutes < 60
      ? relative.format(minutes, 'minute')
      : minutes < 24 * 60
        ? relative.format(Math.floor(minutes / 60), 'hour')
        : relative.format(calendarDays(now, startsAt), 'day');
  return text[0].toUpperCase() + text.slice(1);
}

const TINTS = [
  'bg-tint-violet',
  'bg-tint-peach',
  'bg-tint-mint',
  'bg-tint-sun',
];

export function Dashboard({ meetings }: { meetings: Meeting[] }) {
  // на сервере времени нет: часовой пояс пользователя известен только браузеру
  const now = useSyncExternalStore(subscribe, currentMinute, () => 0);
  const [query, setQuery] = useState('');
  const [day, setDay] = useState(0);
  const [isFormOpen, setFormOpen] = useState(false);
  const [isReadyOpen, setReadyOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [isStarting, startTransition] = useTransition();

  if (!now) return <p className="text-muted">Загружаем встречи…</p>;

  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  // setDate, а не прибавление суток: переход на летнее время
  const days = Array.from({ length: 8 }, (_, offset) => {
    const date = new Date(today);
    date.setDate(date.getDate() + offset);
    return date;
  });
  const weekEnd = days.pop()!;

  const starts = (meeting: Meeting) => new Date(meeting.startsAt);
  const onDay = (date: Date) =>
    meetings.filter(
      (meeting) => starts(meeting).toDateString() === date.toDateString(),
    );
  const selected = onDay(days[day]);
  const next = meetings.find(
    (meeting) => starts(meeting).getTime() + ONGOING > now,
  );
  const later = meetings.filter((meeting) => starts(meeting) >= weekEnd);
  const past = meetings.filter((meeting) => starts(meeting) < today).reverse();

  const needle = query.trim().toLowerCase();
  const found = meetings.filter((meeting) =>
    `${meeting.title} ${meeting.description ?? ''}`
      .toLowerCase()
      .includes(needle),
  );

  const openForm = () => setFormOpen(true);
  const startNow = () =>
    startTransition(async () => {
      const result = await startMeetingNow();
      setError(result.error);
      if (!result.error) setReadyOpen(true);
    });

  const actions = (
    <div className="flex flex-wrap justify-center gap-2">
      <Button
        size="lg"
        variant="outline"
        isPending={isStarting}
        onPress={startNow}
      >
        {isStarting && <Spinner color="current" size="sm" />}
        Начать сейчас
      </Button>
      <Button size="lg" onPress={openForm}>
        + Новая встреча
      </Button>
    </div>
  );

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Мои встречи</h1>
          <p className="text-muted first-letter:uppercase">
            {dayTitle.format(today)}
          </p>
        </div>
        {meetings.length > 0 && actions}
      </div>
      {error && <ErrorAlert message={error} />}

      {meetings.length === 0 ? (
        <section className="flex flex-col items-center gap-4 rounded-3xl border-2 border-dashed border-border bg-surface px-6 py-12 text-center">
          <h2 className="text-xl font-semibold">Запланируйте первую встречу</h2>
          <p className="max-w-md text-muted">
            Здесь появятся ближайшие встречи и расписание на неделю.
          </p>
          {actions}
        </section>
      ) : (
        <>
          <Input
            type="search"
            aria-label="Поиск встреч"
            placeholder="Поиск встреч"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {needle ? (
            found.length > 0 ? (
              <MeetingList title="Найдено" meetings={found} />
            ) : (
              <p className="text-muted">Ничего не найдено</p>
            )
          ) : (
            <>
              {next && (
                <section
                  aria-label="Ближайшая встреча"
                  className="flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-hero p-7 text-white"
                >
                  <div className="flex min-w-0 flex-1 basis-64 flex-col items-start gap-2 wrap-anywhere">
                    <span className="rounded-full bg-highlight px-3 py-1 text-xs font-bold text-highlight-foreground">
                      {countdown(starts(next).getTime(), now)}
                    </span>
                    <h2 className="text-2xl font-semibold">{next.title}</h2>
                    <p className="text-white/85">
                      {formatDateTime(next.startsAt)}
                      {next.description && ` · ${next.description}`}
                    </p>
                  </div>
                  {/* backend пока не даёт ни ссылок, ни видеосвязи */}
                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" isDisabled>
                      Подключиться
                    </Button>
                    <Button variant="secondary" isDisabled>
                      Копировать ссылку
                    </Button>
                  </div>
                </section>
              )}

              <section
                id="schedule"
                className="flex flex-col gap-4 rounded-3xl bg-surface p-3 sm:p-6"
              >
                <h2 className="text-lg font-semibold">Расписание на неделю</h2>
                <div className="grid grid-cols-7 gap-0.5 sm:gap-2">
                  {days.map((date, index) => {
                    const count = onDay(date).length;
                    return (
                      <button
                        key={date.toISOString()}
                        type="button"
                        onClick={() => setDay(index)}
                        aria-pressed={day === index}
                        aria-label={`${dayTitle.format(date)}, встреч: ${count}`}
                        className="flex min-h-18 cursor-pointer flex-col items-center justify-center rounded-2xl border border-border outline-offset-2 aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-accent-foreground"
                      >
                        <span className="text-xs">{weekday.format(date)}</span>
                        <span className="text-xl font-bold">
                          {date.getDate()}
                        </span>
                        <span className="h-4 text-xs">
                          {'•'.repeat(Math.min(count, 3))}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {selected.length > 0 ? (
                  <ul className="flex flex-col gap-2">
                    {selected.map((meeting, index) => (
                      <li
                        key={meeting.id}
                        className={`flex gap-4 rounded-2xl px-4 py-3 ${TINTS[index % TINTS.length]}`}
                      >
                        <time
                          dateTime={meeting.startsAt}
                          className="w-14 shrink-0 font-bold"
                        >
                          {time.format(starts(meeting))}
                        </time>
                        <div className="min-w-0 wrap-anywhere">
                          <h3 className="font-semibold">{meeting.title}</h3>
                          {meeting.description && (
                            <p className="text-sm">{meeting.description}</p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-border p-4">
                    <span className="text-muted">В этот день свободно</span>
                    <Button variant="secondary" onPress={openForm}>
                      Запланировать
                    </Button>
                  </div>
                )}
              </section>
              <MeetingList title="Позже" meetings={later} />
              <MeetingList title="Прошедшие" meetings={past} />
            </>
          )}
        </>
      )}

      <NewMeetingDialog
        isOpen={isFormOpen}
        onClose={() => setFormOpen(false)}
      />
      <MeetingReadyDialog
        isOpen={isReadyOpen}
        onClose={() => setReadyOpen(false)}
      />
    </>
  );
}
