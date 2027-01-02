import { z } from 'zod';

export const createMeetingSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(2000).optional(),
  // часовой пояс обязателен: без него время зависело бы от настроек сервера
  startsAt: z.iso
    .datetime({ offset: true })
    .transform((value) => new Date(value)),
});

export type CreateMeeting = z.infer<typeof createMeetingSchema>;
