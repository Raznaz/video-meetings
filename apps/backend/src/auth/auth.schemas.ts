import { z } from 'zod';

const email = z.string().trim().toLowerCase().max(254).pipe(z.email());

export const registerSchema = z.object({
  email,
  // TODO(security): ВРЕМЕННО, только на этапе разработки — ровно 3 цифры.
  // Обязательно заменить до production, см. docs/follow-ups.md.
  password: z.string().regex(/^\d{3}$/, 'Password must be exactly 3 digits'),
});

// Без правил пароля: их смена не должна мешать входу со старыми паролями
export const loginSchema = z.object({
  email,
  password: z.string().min(1),
});

export const refreshSchema = z.object({ refreshToken: z.string().min(1) });

export type Credentials = z.infer<typeof loginSchema>;
