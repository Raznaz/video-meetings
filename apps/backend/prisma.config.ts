import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';
import { defineConfig } from 'prisma/config';

// Общий .env лежит в корне репозитория
config({
  path: fileURLToPath(new URL('../../.env', import.meta.url)),
  quiet: true,
});

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // Не env(): `prisma generate` при установке пакетов должен работать и без .env
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
