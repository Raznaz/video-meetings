// повторяет ответ GET /meetings backend-приложения
export type Meeting = {
  id: string;
  title: string;
  description: string | null;
  startsAt: string;
};

export function getMockMeetings(now: Date): Meeting[] {
  const at = (dayOffset: number, hours: number, minutes = 0) => {
    const date = new Date(now);
    date.setDate(date.getDate() + dayOffset);
    date.setHours(hours, minutes, 0, 0);
    return date.toISOString();
  };

  return [
    {
      id: '1',
      title: 'Планирование спринта',
      description: 'Обсуждаем задачи на ближайшие две недели.',
      startsAt: new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: '2',
      title: 'Дизайн-ревью',
      description: 'Смотрим новые макеты комнаты встречи.',
      startsAt: at(1, 11),
    },
    {
      id: '3',
      title: 'Созвон с заказчиком',
      description: null,
      startsAt: at(3, 15, 30),
    },
    {
      id: '4',
      title: 'Ретроспектива',
      description: 'Что получилось в прошлом спринте и что улучшить.',
      startsAt: at(-5, 10),
    },
  ];
}
