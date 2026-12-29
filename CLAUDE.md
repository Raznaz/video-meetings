# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

npm workspaces monorepo for a video meetings service: `apps/frontend` (Next.js 16, App Router, Tailwind 4) on port 3000 and `apps/backend` (NestJS 12, Prisma 7, PostgreSQL) on port 3001. So far it is scaffolding only: no domain models and no frontend–backend integration.

Read `apps/frontend/AGENTS.md` or `apps/backend/AGENTS.md` before writing code in that app: both frameworks are newer than your training data. Next.js docs are in `node_modules/next/dist/docs/`.

## Commands

Run from the repository root. Node comes from `.nvmrc`, so run `nvm use` first.

```bash
npm install                              # also runs `prisma generate`
cp apps/backend/.env.example apps/backend/.env
npm run db:up                            # Postgres in Docker; the backend does not start without it
npm run dev                              # both apps; dev:frontend / dev:backend for one

npm run lint        # lint:fix
npm run format      # format:check
npm run typecheck
npm test            # backend only: the frontend has no tests
npm run test:e2e    # needs the database
npm run build
npm run db:migrate  # db:generate, db:studio
```

Single test (paths are relative to `apps/backend`):

```bash
npm test --workspace=backend -- src/app.controller.spec.ts -t "Hello World"
npm run test:e2e --workspace=backend -- test/app.e2e-spec.ts
```

CI (`.github/workflows/ci.yml`) runs `format:check`, `lint`, `typecheck`, `test`, `test:e2e`, `build`. Lint fails on any warning.

## Architecture

- **Backend is ESM**: relative imports end in `.js`, there is no `__dirname`, tests use Vitest (`vi`, not `jest`).
- **Database access**: `PrismaModule` is global, so inject `PrismaService` without importing the module. The client uses the `pg` driver adapter and is generated into `apps/backend/src/generated/prisma` (gitignored; run `db:generate` after editing `prisma/schema.prisma`). `onModuleInit` runs a real query because `$connect()` alone does not open a connection with the adapter.
- **Configuration**: `apps/backend/.env` is read by `ConfigModule` at runtime and by `prisma.config.ts` for the CLI. Add new variables to `.env.example` too. `prisma.config.ts` deliberately tolerates a missing `DATABASE_URL` so that installs work without `.env`.
- **Tooling ownership**: Prettier has one config at the root; ESLint and lint-staged are configured per app.

## Constraints

- `prisma`, `@prisma/client` and `@prisma/adapter-pg` are pinned to the same exact version; upgrade them together.
- TypeScript stays on 6.x and ESLint on 9.x until the lint plugins support newer majors.
- The Compose project is named `video-meetings-dev` on purpose: `video-meetings` belongs to an older container and volume that must not be touched.
- Deferred issues are tracked in `docs/follow-ups.md`; check off items there when resolved.
