# Auth Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Регистрация, вход и выход через готовое API; главная доступна только вошедшему и показывает его email.

**Architecture:** Браузер не обращается к API: это делают Server Actions, `proxy.ts` и серверные компоненты Next. Токены лежат в httpOnly cookie, `proxy.ts` перенаправляет гостей и обновляет пару токенов.

**Tech Stack:** Next.js 16.5.3 (App Router, `cacheComponents`), React 19, HeroUI 3.2, Tailwind 4, NestJS API на порту 3001.

**Spec:** `docs/superpowers/specs/2027-01-02-auth-pages-design.md`

## Global Constraints

- Перед кодом читать `apps/frontend/AGENTS.md`, документацию в `node_modules/next/dist/docs/app/` и `node_modules/@heroui/react/docs/`; для UI загружать скилл `heroui-react`.
- Backend не меняется. Новые зависимости и тестовая инфраструктура не добавляются.
- Тексты интерфейса на русском; светлая и тёмная тема (класс `.dark`).
- `API_URL` по умолчанию `http://localhost:3001`. Файлы `.env*` не читать и не менять.
- Cookie `access_token` и `refresh_token`: `httpOnly`, `sameSite: 'lax'`, `path: '/'`, `secure` в production.
- Пароль при регистрации `^\d{3}$`; при входе достаточно непустого.
- Lint не допускает предупреждений. Команды запускаются из корня после `nvm use`.
- Ветка `feat/auth-pages` от `feat/home-page`: в открытый PR #5 эта работа не попадает. Push и PR только по просьбе.

**Тесты:** по спецификации во фронтенде их нет. Каждая задача проверяется `npm run lint`, `npm run typecheck` и прогоном в браузере (Playwright MCP) при запущенных `npm run db:up` и `npm run dev`.

## Review Focus

1. Два одновременных запроса с одним refresh-токеном: сессия не отзывается (Task 2).
2. API недоступен в момент обновления токена: cookie не удаляются (Task 2).
3. «Выйти» после того, как access cookie истекла: пользователь остаётся разлогинен (Task 3).
4. Cookie есть, а пользователя уже нет: одно перенаправление на `/login` без цикла (Task 3).
5. Ошибка входа: введённые email и пароль не стираются, email с пробелами и заглавными принимается (Task 1).

---

### Task 1: Страницы входа и регистрации

**Files:**

- Create: `apps/frontend/src/lib/api.ts`, `apps/frontend/src/lib/session.ts`
- Create: `apps/frontend/src/app/auth-actions.ts`
- Create: `apps/frontend/src/app/(auth)/layout.tsx`, `(auth)/auth-form.tsx`, `(auth)/login/page.tsx`, `(auth)/register/page.tsx`

**Interfaces (Produces):**

```ts
// lib/api.ts
export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}
export function apiFetch(path: string, init?: RequestInit): Promise<Response>;
// API_URL + path, cache: 'no-store'; сетевая ошибка пробрасывается

// lib/session.ts
export const ACCESS_COOKIE = 'access_token';
export const REFRESH_COOKIE = 'refresh_token';
export function sessionCookies(tokens: TokenPair): ResponseCookie[];
// maxAge: access 14 * 60 (раньше TTL токена в 15 минут), refresh 30 * 24 * 60 * 60

// app/auth-actions.ts ('use server')
export type AuthState = { error?: string };
export function login(state: AuthState, data: FormData): Promise<AuthState>;
export function register(state: AuthState, data: FormData): Promise<AuthState>;
```

`ResponseCookie` берётся из типов `next/dist/compiled/@edge-runtime/cookies` (или выводится из параметров `NextResponse.cookies.set`).

- [ ] **Step 1: Ветка**

```bash
git switch -c feat/auth-pages
git add docs/superpowers/specs/2027-01-02-auth-pages-design.md docs/superpowers/plans/2027-01-02-auth-pages.md
git commit -m "docs: add auth pages design and plan"
```

- [ ] **Step 2: `lib/api.ts`, `lib/session.ts`, `auth-actions.ts`**

При успехе действие ставит cookie и вызывает `redirect('/')` вне `try`. Ошибки возвращаются в `state.error`:

| Условие                     | Текст                                 |
| --------------------------- | ------------------------------------- |
| 409                         | `Этот email уже зарегистрирован`      |
| 401                         | `Неверный email или пароль`           |
| 400                         | `Проверьте email и пароль`            |
| сетевая ошибка, 5xx, прочее | `Сервер недоступен, попробуйте позже` |

- [ ] **Step 3: Форма и страницы**

`auth-form.tsx`: client-компонент `AuthForm({ mode }: { mode: 'login' | 'register' })`, `useActionState`.

- `Form` получает и `action={formAction}`, и `onSubmit`, который делает `preventDefault()` и `startTransition(() => formAction(new FormData(form)))`: так React не очищает поля после ошибки.
- `TextField` `email` (`type="email"`, `isRequired`) и `password` (`isRequired`); в режиме `register` `validate` по `^\d{3}$` с текстом `Пароль должен состоять из 3 цифр`.
- `autoComplete`: `email`, `current-password` / `new-password`.
- Пароль в `InputGroup`, в `Suffix` кнопка «Показать»/«Скрыть» (`type="button"`).
- Ошибка действия: `Alert status="danger"`.
- Кнопка `isPending` со `Spinner`: «Войти» / «Создать аккаунт».
- Ссылка: «Нет аккаунта? Зарегистрируйтесь» / «Уже есть аккаунт? Войти».

Заголовки страниц «Вход» и «Регистрация», с `metadata.title`.

`(auth)/layout.tsx`: с `lg` два столбца, ниже только форма. Левая панель на `bg-accent text-accent-foreground`: «Video Meetings» и три пункта: «Все встречи в одном списке», «Ближайшая встреча всегда перед глазами», «Светлая и тёмная тема». Заявлять несуществующие функции нельзя.

- [ ] **Step 4: Проверка**

Run: `npm run lint && npm run typecheck`. Expected: без ошибок и предупреждений.

В браузере:

- `/register` с новым email и `123` ведёт на `/`, обе cookie есть и `httpOnly`.
- Тот же email ещё раз: «Этот email уже зарегистрирован».
- `/register` с `12a`: ошибка у поля, запроса нет.
- `/login` с `999`: «Неверный email или пароль», оба поля сохранили значения.
- `/login` с тем же email заглавными и с пробелами по краям и `123`: вход проходит.
- Backend остановлен: «Сервер недоступен, попробуйте позже».

- [ ] **Step 5: Commit** `feat(frontend): add login and registration pages`

---

### Task 2: Защита маршрутов и обновление токенов

**Files:**

- Create: `apps/frontend/src/proxy.ts`

**Interfaces:**

- Consumes: `apiFetch`, `TokenPair`, `sessionCookies`, `ACCESS_COOKIE`, `REFRESH_COOKIE`.
- Produces: `proxy(request: NextRequest)` и `config.matcher` без `_next/static`, `_next/image`, файлов из `public/` и `favicon.ico`.

- [ ] **Step 1: `proxy.ts`**

Порядок:

1. Не `GET`/`HEAD`: `NextResponse.next()`. Так Server Actions не получают чужих редиректов и повторных `Set-Cookie`.
2. Нет access, есть refresh: `POST /auth/refresh` с `{ refreshToken }`.
   - 200: новые cookie и в `request.cookies` (их видит страница), и в ответе.
   - 401/400: удалить обе cookie, дальше пользователь считается гостем.
   - сетевая ошибка или 5xx: cookie не трогать, пропустить запрос.
3. Гость не на `/login` и не на `/register`: redirect на `/login`.
4. Есть сессия на `/login` или `/register`: redirect на `/`.

Cookie из пункта 2 должны попасть и в ответ-redirect.

Повторный refresh с тем же токеном API считает кражей и отзывает всю сессию. Поэтому обращения объединяются:

```ts
const inFlight = new Map<string, Promise<RefreshResult>>(); // ключ: старый refresh-токен
// RefreshResult = { tokens: TokenPair } | 'rejected' | 'unavailable'
// запись удаляется через 10 с после ответа; 'unavailable' удаляется сразу
```

- [ ] **Step 2: Проверка**

Run: `npm run lint && npm run typecheck`. Expected: PASS.

- Гость на `/` попадает на `/login`; вошедший на `/login` попадает на `/`.
- Удалить только `access_token`, открыть `/`: страница открылась, обе cookie новые.
- Взять текущий `refresh_token` и отправить два параллельных запроса:
  `curl -si http://localhost:3000/ -b "refresh_token=$T" & curl -si http://localhost:3000/ -b "refresh_token=$T" & wait`.
  Expected: оба 200 с одинаковыми `Set-Cookie`; новый refresh-токен после этого снова обновляется.
- Остановить backend, удалить `access_token`, открыть `/`: `refresh_token` на месте.

- [ ] **Step 3: Commit** `feat(frontend): protect routes and refresh session in proxy`

---

### Task 3: Пользователь в шапке и выход

**Files:**

- Create: `apps/frontend/src/app/user-menu.tsx`, `apps/frontend/src/app/session-expired/route.ts`
- Modify: `apps/frontend/src/app/auth-actions.ts`, `apps/frontend/src/app/page.tsx` (заменить «Анна К.»)

**Interfaces:**

- Consumes: `apiFetch`, `ACCESS_COOKIE`, `REFRESH_COOKIE`.
- Produces: `logout(): Promise<void>` (удаляет обе cookie, `redirect('/login')`); `UserMenu()` — async server component; `GET /session-expired`.

- [ ] **Step 1: Реализация**

`UserMenu` запрашивает `GET /auth/me` (`{ id: string; email: string }`) с `Authorization: Bearer <access>`, показывает аватар с первой буквой, email (на узком экране обрезается) и кнопку «Выйти» в `<form action={logout}>`. В `page.tsx` он стоит в своём `<Suspense>`. Ответ 401: `redirect('/session-expired')`. Другая ошибка или недоступный API: вместо email текст «Профиль недоступен», кнопка «Выйти» остаётся.

`session-expired` сам повторяет запрос `/auth/me` и удаляет cookie только при 401 или отсутствии access-cookie без refresh, затем ведёт на `/login`; иначе на `/`. Поэтому чужая ссылка не разлогинит пользователя.

- [ ] **Step 2: Проверка**

Run: `npm run lint && npm run typecheck && npm run format:check && npm run build`. Expected: PASS.

- В шапке email вошедшего; «Выйти» ведёт на `/login`, `/` после этого недоступна.
- Удалить `access_token` и нажать «Выйти» без перезагрузки: обе cookie исчезли.
- Удалить пользователя через `npm run db:studio` (только созданного для проверки), обновить `/`: `/login`, без цикла.
- Открыть `/session-expired` с живой сессией: попадаем на `/`.
- Снимки `/login`, `/register`, `/` в 1280 и 375 px, в светлой и тёмной теме; в консоли нет ошибок.

- [ ] **Step 3: Commit** `feat(frontend): show current user and add logout`
