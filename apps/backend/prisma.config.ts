import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // Не env(): `prisma generate` при установке пакетов должен работать и без .env
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
