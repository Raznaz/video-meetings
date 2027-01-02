/** Пользователь без passwordHash: только это можно отдавать наружу */
export interface User {
  id: string;
  email: string;
}
