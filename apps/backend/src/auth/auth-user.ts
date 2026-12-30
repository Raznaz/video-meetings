/** Пользователь без passwordHash: только это можно отдавать наружу */
export interface AuthUser {
  id: string;
  email: string;
}
