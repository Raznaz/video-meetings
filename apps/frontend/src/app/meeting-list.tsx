import type { Meeting } from './mock-meetings';

const dateFormat = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});

export function MeetingTime({ startsAt }: { startsAt: string }) {
  return (
    <time dateTime={startsAt} className="text-sm text-foreground/60">
      {dateFormat.format(new Date(startsAt))}
    </time>
  );
}

export function MeetingList({
  title,
  meetings,
}: {
  title: string;
  meetings: Meeting[];
}) {
  if (meetings.length === 0) {
    return null;
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-medium text-foreground/60">{title}</h2>
      <ul className="divide-y divide-foreground/10 rounded-xl border border-foreground/10">
        {meetings.map((meeting) => (
          <li
            key={meeting.id}
            className="flex flex-col gap-1 p-4 sm:flex-row sm:gap-4"
          >
            <div className="shrink-0 sm:w-40">
              <MeetingTime startsAt={meeting.startsAt} />
            </div>
            <div className="min-w-0 wrap-anywhere">
              <h3 className="font-medium">{meeting.title}</h3>
              {meeting.description && (
                <p className="text-sm text-foreground/60">
                  {meeting.description}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
