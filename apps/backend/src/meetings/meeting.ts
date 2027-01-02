import type { Prisma } from '../generated/prisma/client.js';

/** Поля встречи, которые отдаются клиенту */
export const meetingSelect = {
  id: true,
  title: true,
  description: true,
  startsAt: true,
  ownerId: true,
  createdAt: true,
} satisfies Prisma.MeetingSelect;

export type Meeting = Prisma.MeetingGetPayload<{
  select: typeof meetingSelect;
}>;
