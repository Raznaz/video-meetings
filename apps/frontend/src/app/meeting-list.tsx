import type { Meeting } from '@/lib/meetings';

const dateFormat = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});

export const formatDateTime = (startsAt: string) =>
  dateFormat.format(new Date(startsAt));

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
      <h2 className="text-lg font-semibold">{title}</h2>
      <ul className="divide-y divide-border rounded-3xl bg-surface">
        {meetings.map((meeting) => (
          <li
            key={meeting.id}
            className="flex flex-col gap-1 p-4 sm:flex-row sm:gap-4"
          >
            <time
              dateTime={meeting.startsAt}
              className="shrink-0 text-sm text-muted sm:w-40"
            >
              {formatDateTime(meeting.startsAt)}
            </time>
            <div className="min-w-0 wrap-anywhere">
              <h3 className="font-medium">{meeting.title}</h3>
              {meeting.description && (
                <p className="text-sm text-muted">{meeting.description}</p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
