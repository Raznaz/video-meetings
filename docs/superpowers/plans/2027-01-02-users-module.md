# Users Module Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Вынести создание и поиск пользователей из `src/auth` в новый `src/users`.

**Architecture:** `UsersModule` без контроллера регистрирует только CQRS-обработчики и единственный обращается к `prisma.user`. `auth` хеширует и проверяет пароль и общается с `users` через `CommandBus` и `QueryBus`.

**Tech Stack:** NestJS 12, `@nestjs/cqrs`, Prisma 7, Vitest.

**Spec:** `docs/superpowers/specs/2027-01-02-users-module-design.md`

## Global Constraints

- HTTP API, схема базы и фронтенд не меняются.
- Backend на ESM: относительные импорты заканчиваются на `.js`, в тестах `vi`, не `jest`.
- `CqrsModule.forRoot()` уже вызван в `AuthModule`, повторно не импортировать. `PrismaModule` глобальный.
- `auth` импортирует из `users` только команды, запросы и тип `User`, не `UsersModule`.
- Существующие e2e-тесты не меняются, только дополняются.
- Пути ниже относительно `apps/backend`. Команды запускаются из корня репозитория после `nvm use`.

## Review Focus

Тесты на каждый пункт добавлены в задачи:

1. Токен удалённого пользователя: `GET /auth/me` отвечает 401 (задача 1).
2. Сбой базы при регистрации (не P2002) не превращается в 409 (задача 2).
3. Вход с неизвестным email всё равно проверяет пароль против фиктивного хеша (задача 3).
4. Поиск по email отдаёт только `id` и `passwordHash` (задача 3).

## Перед началом

```bash
git switch -c refactor/users-module origin/main
nvm use && npm run db:up
npm run test:e2e        # исходное состояние: всё проходит
git add docs/superpowers && git commit -m "docs: add users module spec and plan"
```

---

### Task 1: Модуль `users` и поиск по id

**Files:**

- Create: `src/users/user.ts`, `src/users/users.module.ts`
- Move (`git mv`): `src/auth/queries/get-user-by-id.{query,handler}.ts` → `src/users/queries/`
- Delete: `src/auth/auth-user.ts`
- Modify: `src/app.module.ts`, `src/auth/auth.module.ts`, `src/auth/jwt.auth.ts`, `src/auth/auth.controller.ts`, `src/meetings/meetings.controller.ts`
- Test: `test/auth.e2e-spec.ts`

**Interfaces:**

- Produces: `interface User { id: string; email: string }` в `users/user.ts`; `GetUserByIdQuery extends Query<User | null>`; `UsersModule`.

- [ ] **Step 1: Добавить e2e-тест** в `describe('GET /auth/me')`. Он описывает уже существующее поведение и должен пройти сразу:

```ts
it('отвечает 401, если пользователь удалён', async () => {
  const { email, tokens } = await register();
  const prisma = app.get(PrismaService);
  // семьи токенов не связаны с User внешним ключом, afterAll их не найдёт
  await prisma.$executeRaw`
    DELETE FROM "TokenFamily" WHERE "userId" IN (
      SELECT id FROM "User" WHERE email = ${email})`;
  await prisma.$executeRaw`DELETE FROM "User" WHERE email = ${email}`;

  await getMe(tokens.accessToken).expect(401);
});
```

- [ ] **Step 2:** `npm run test:e2e --workspace=backend -- test/auth.e2e-spec.ts` → PASS.
- [ ] **Step 3: Перенести запрос.** `AuthUser` переименовать в `User` во всех местах использования. `UsersModule` регистрирует `GetUserByIdHandler`, подключается в `AppModule` рядом с `AuthModule`; из `AuthModule` обработчик убрать.
- [ ] **Step 4:** `npm run typecheck && npm run lint && npm run test:e2e` → всё проходит.
- [ ] **Step 5: Commit** `refactor(backend): move user lookup into users module`

### Task 2: Создание пользователя

**Files:**

- Create: `src/users/commands/create-user.command.ts`, `create-user.handler.ts`, `create-user.handler.spec.ts`
- Modify: `src/users/users.module.ts`, `src/auth/commands/register-user.handler.ts`

**Interfaces:**

- Produces: `new CreateUserCommand(email: string, passwordHash: string)`, `extends Command<{ id: string }>`; `CreateUserHandler(prisma: PrismaService)`.
- `RegisterUserHandler(commandBus: CommandBus, passwordHasher: PasswordHasher, tokens: TokenService)`.

- [ ] **Step 1: Написать тест** `create-user.handler.spec.ts`. Обработчик создаётся напрямую, с `prisma = { user: { create: vi.fn() } }`:

```ts
const command = new CreateUserCommand('a@b.test', 'hash');

it('занятый email даёт ConflictException', async () => {
  create.mockRejectedValue(
    new Prisma.PrismaClientKnownRequestError('duplicate', {
      code: 'P2002',
      clientVersion: '7.10.1',
    }),
  );
  await expect(handler.execute(command)).rejects.toThrow(
    new ConflictException('Email is already registered'),
  );
});

it('другая ошибка базы пробрасывается как есть', async () => {
  const failure = new Error('connection lost');
  create.mockRejectedValue(failure);
  await expect(handler.execute(command)).rejects.toBe(failure);
});
```

- [ ] **Step 2:** `npm test --workspace=backend -- src/users` → FAIL, модуля `create-user.command.js` ещё нет.
- [ ] **Step 3: Реализовать команду и обработчик.** Перенести `try/catch` из `createUser` в `RegisterUserHandler`, включая комментарий про уникальный индекс; `select: { id: true }`. `RegisterUserHandler` хеширует пароль, выполняет команду и выпускает токены; `PrismaService` и `Prisma` ему больше не нужны. Зарегистрировать обработчик в `UsersModule`.
- [ ] **Step 4:** `npm test && npm run typecheck && npm run lint && npm run test:e2e` → всё проходит.
- [ ] **Step 5: Commit** `refactor(backend): create users through CreateUserCommand`

### Task 3: Поиск по email и вход

**Files:**

- Create: `src/users/queries/find-user-by-email.query.ts`, `find-user-by-email.handler.ts`, `find-user-by-email.handler.spec.ts`, `src/auth/commands/login.handler.spec.ts`
- Modify: `src/users/users.module.ts`, `src/auth/commands/login.handler.ts`

**Interfaces:**

- Produces: `new FindUserByEmailQuery(email: string)`, `extends Query<{ id: string; passwordHash: string } | null>`; `FindUserByEmailHandler(prisma: PrismaService)`.
- `LoginHandler(queryBus: QueryBus, passwordHasher: PasswordHasher, tokens: TokenService)`.

- [ ] **Step 1: Написать тесты.**

`find-user-by-email.handler.spec.ts`, с `prisma = { user: { findUnique: vi.fn() } }`:

```ts
it('запрашивает только id и passwordHash', async () => {
  await handler.execute(new FindUserByEmailQuery('a@b.test'));
  expect(findUnique).toHaveBeenCalledWith({
    where: { email: 'a@b.test' },
    select: { id: true, passwordHash: true },
  });
});
```

`login.handler.spec.ts`, с моками `queryBus.execute` → `null`, `verify` → `false`, `tokens.issue`:

```ts
it('для неизвестного email проверяет пароль против фиктивного хеша', async () => {
  await expect(
    handler.execute(new LoginCommand('a@b.test', '123')),
  ).rejects.toThrow(new UnauthorizedException('Invalid email or password'));
  expect(verify).toHaveBeenCalledWith('123', undefined);
  expect(issue).not.toHaveBeenCalled();
});
```

- [ ] **Step 2:** `npm test` → FAIL: нет `find-user-by-email.query.js`, а `LoginHandler` пока обращается к `prisma.user`.
- [ ] **Step 3: Реализовать запрос и обработчик,** зарегистрировать в `UsersModule`, перевести `LoginHandler` на `queryBus`. Комментарии в нём сохранить.
- [ ] **Step 4:** `npm run format:check && npm run lint && npm run typecheck && npm test && npm run test:e2e && npm run build` → всё проходит. `grep -rn "prisma\.user" apps/backend/src --exclude-dir=generated` находит совпадения только в `src/users`.
- [ ] **Step 5: Commit** `refactor(backend): find users through FindUserByEmailQuery`
