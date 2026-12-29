# Video Meetings

Монорепозиторий на npm workspaces.

| Проект          | Стек                                                  | Адрес                 |
| --------------- | ----------------------------------------------------- | --------------------- |
| `apps/frontend` | Next.js (App Router), TypeScript, Tailwind CSS        | http://localhost:3000 |
| `apps/backend`  | Nest.js (ESM), TypeScript, Prisma, PostgreSQL, Vitest | http://localhost:3001 |

## Первый запуск

Нужны Node.js из `.nvmrc` и запущенный Docker.

```bash
nvm install
npm install
cp apps/backend/.env.example apps/backend/.env
npm run db:up
npm run dev
```

## Скрипты

Все команды запускаются из корня.

| Команда                                | Что делает                                  |
| -------------------------------------- | ------------------------------------------- |
| `npm run dev`                          | Запускает оба проекта в режиме разработки   |
| `npm run dev:frontend` / `dev:backend` | Запускает один проект                       |
| `npm run build`                        | Собирает оба проекта                        |
| `npm run lint` / `lint:fix`            | Проверяет код ESLint / исправляет ошибки    |
| `npm run format` / `format:check`      | Форматирует код Prettier / только проверяет |
| `npm run typecheck`                    | Проверяет типы                              |
| `npm test`                             | Запускает модульные тесты                   |
| `npm run test:e2e`                     | Запускает e2e-тесты, нужна база             |
| `npm run db:up` / `db:down`            | Запускает / останавливает PostgreSQL        |
| `npm run db:generate`                  | Генерирует Prisma Client                    |
| `npm run db:migrate`                   | Создаёт и применяет миграции                |
| `npm run db:studio`                    | Открывает Prisma Studio                     |

Перед коммитом Husky запускает lint-staged: ESLint и Prettier для изменённых файлов.
