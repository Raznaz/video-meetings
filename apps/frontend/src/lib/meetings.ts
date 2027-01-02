// повторяет ответ GET /meetings backend-приложения
export type Meeting = {
  id: string;
  title: string;
  description: string | null;
  startsAt: string;
};
