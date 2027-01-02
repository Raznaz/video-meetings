'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { jsonPost } from '@/lib/api';
import { authFetch } from '@/lib/auth-fetch';

export type CreateResult = { error?: string };

export async function createMeeting(input: {
  title: string;
  description?: string;
  startsAt: string;
}): Promise<CreateResult> {
  // поля проверяет API: здесь аргументы только передаются дальше
  const response = await authFetch('/meetings', jsonPost(input));
  if (response === 'expired') redirect('/session-expired');
  if (response === 'unavailable') {
    return { error: 'Не удалось создать встречу, попробуйте позже' };
  }
  refresh();
  return {};
}

export async function startMeetingNow() {
  return createMeeting({
    title: 'Быстрая встреча',
    startsAt: new Date().toISOString(),
  });
}
