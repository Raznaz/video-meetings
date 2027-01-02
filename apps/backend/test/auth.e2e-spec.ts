import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';

// TODO(security): ВРЕМЕННО, только на этапе разработки — пароль это ровно 3 цифры.
// До выхода в production заменить на нормальную политику паролей и переписать
// тесты ниже. См. docs/follow-ups.md.
const PASSWORD = '123';
const WRONG_PASSWORD = '321';

const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;

// База разработки общая, поэтому у каждого запуска свой домен: после тестов
// удаляются только созданные им пользователи.
const EMAIL_DOMAIN = `e2e-${randomUUID()}.test`;

interface Tokens {
  accessToken: string;
  refreshToken: string;
}

interface Me {
  id: string | number;
  email: string;
}

const newEmail = () => `user-${randomUUID()}@${EMAIL_DOMAIN}`;

const decodePayload = (jwt: string) =>
  JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString()) as Record<
    string,
    unknown
  >;

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;
  let registered = false;

  const post = (path: string, body: object) =>
    request(app.getHttpServer()).post(path).send(body);

  const getMe = (token?: string) => {
    const req = request(app.getHttpServer()).get('/auth/me');
    return token ? req.set('Authorization', `Bearer ${token}`) : req;
  };

  const register = async (email = newEmail()) => {
    const res = await post('/auth/register', {
      email,
      password: PASSWORD,
    }).expect(201);
    registered = true;
    return { email, tokens: res.body as Tokens };
  };

  const refresh = (refreshToken: string) =>
    post('/auth/refresh', { refreshToken });

  const expectTokens = (body: unknown) => {
    expect(body).toEqual({
      accessToken: expect.stringMatching(/^[\w-]+\.[\w-]+\.[\w-]+$/) as string,
      refreshToken: expect.stringMatching(/\S+/) as string,
    });
  };

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    // Пока регистрации нет, таблицы пользователей тоже нет — удалять нечего.
    if (registered) {
      const prisma = app.get(PrismaService);
      await prisma.$executeRaw`
        DELETE FROM "TokenFamily" WHERE "userId" IN (
          SELECT id FROM "User" WHERE email LIKE ${`%@${EMAIL_DOMAIN}`})`;
      await prisma.$executeRaw`
        DELETE FROM "User" WHERE email LIKE ${`%@${EMAIL_DOMAIN}`}`;
    }
    await app.close();
  });

  describe('POST /auth/register', () => {
    it('создаёт пользователя и возвращает пару токенов', async () => {
      const { tokens } = await register();

      expectTokens(tokens);
    });

    it('не хранит пароль в открытом виде', async () => {
      const { email } = await register();

      const rows = await app.get(PrismaService).$queryRaw<
        Record<string, unknown>[]
      >`SELECT * FROM "User" WHERE email = ${email}`;

      expect(rows).toHaveLength(1);
      expect(Object.values(rows[0])).not.toContain(PASSWORD);
    });

    it('отвечает 409, если email уже занят', async () => {
      const { email } = await register();

      await post('/auth/register', { email, password: PASSWORD }).expect(409);
    });

    it('не различает регистр букв в email', async () => {
      const { email } = await register();

      await post('/auth/register', {
        email: email.toUpperCase(),
        password: PASSWORD,
      }).expect(409);
    });

    it('при одновременной регистрации одного email создаёт только одного пользователя', async () => {
      const body = { email: newEmail(), password: PASSWORD };

      const responses = await Promise.all([
        post('/auth/register', body),
        post('/auth/register', body),
      ]);
      registered ||= responses.some((res) => res.status === 201);

      expect(responses.map((res) => res.status).sort()).toEqual([201, 409]);
    });

    it.each([
      ['нет email', { password: PASSWORD }],
      ['некорректный email', { email: 'not-an-email', password: PASSWORD }],
      ['нет пароля', { email: newEmail() }],
      // TODO(security): правила пароля временные, см. комментарий выше
      ['пароль из 2 цифр', { email: newEmail(), password: '12' }],
      ['пароль из 4 цифр', { email: newEmail(), password: '1234' }],
      ['пароль из букв', { email: newEmail(), password: 'abc' }],
      ['пароль числом', { email: newEmail(), password: 123 }],
    ])('отвечает 400: %s', async (_name, body) => {
      await post('/auth/register', body).expect(400);
    });
  });

  describe('POST /auth/login', () => {
    it('возвращает пару токенов по верным email и паролю', async () => {
      const { email } = await register();

      const res = await post('/auth/login', {
        email,
        password: PASSWORD,
      }).expect(200);

      expectTokens(res.body);
    });

    it('принимает email в другом регистре', async () => {
      const { email } = await register();

      await post('/auth/login', {
        email: email.toUpperCase(),
        password: PASSWORD,
      }).expect(200);
    });

    it('не позволяет отличить неверный пароль от неизвестного email', async () => {
      const { email } = await register();

      const wrongPassword = await post('/auth/login', {
        email,
        password: WRONG_PASSWORD,
      }).expect(401);
      const unknownEmail = await post('/auth/login', {
        email: newEmail(),
        password: PASSWORD,
      }).expect(401);

      expect(wrongPassword.body).toEqual(unknownEmail.body);
    });

    it.each([
      ['нет email', { password: PASSWORD }],
      ['нет пароля', { email: newEmail() }],
    ])('отвечает 400: %s', async (_name, body) => {
      await post('/auth/login', body).expect(400);
    });
  });

  describe('GET /auth/me', () => {
    it('возвращает только id и email владельца токена', async () => {
      const { email, tokens } = await register();

      const res = await getMe(tokens.accessToken).expect(200);
      const me = res.body as Me;

      expect(me).toEqual({ id: me.id, email });
      expect(me.id).toBeDefined();
      expect(decodePayload(tokens.accessToken).sub).toBe(String(me.id));
    });

    it('выдаёт access-токен на 15 минут', async () => {
      const { tokens } = await register();
      const { iat, exp } = decodePayload(tokens.accessToken);

      expect(Number(exp) - Number(iat)).toBe(ACCESS_TOKEN_TTL_SECONDS);
    });

    it('отвечает 401 на просроченный access-токен', async () => {
      const { tokens } = await register();

      vi.useFakeTimers({ toFake: ['Date'] });
      try {
        vi.setSystemTime(Date.now() + (ACCESS_TOKEN_TTL_SECONDS + 60) * 1000);

        await getMe(tokens.accessToken).expect(401);
      } finally {
        vi.useRealTimers();
      }
    });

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

    it('отвечает 401 без токена', async () => {
      await getMe().expect(401);
    });

    it('отвечает 401 на токен с подменённой подписью', async () => {
      const { tokens } = await register();
      const [header, payload] = tokens.accessToken.split('.');

      await getMe(`${header}.${payload}.${'A'.repeat(43)}`).expect(401);
    });

    it('не принимает refresh-токен вместо access-токена', async () => {
      const { tokens } = await register();

      await getMe(tokens.refreshToken).expect(401);
    });
  });

  describe('POST /auth/refresh', () => {
    it('обменивает refresh-токен на новую рабочую пару', async () => {
      const { tokens } = await register();

      const res = await refresh(tokens.refreshToken).expect(200);
      const next = res.body as Tokens;

      expectTokens(next);
      expect(next.refreshToken).not.toBe(tokens.refreshToken);
      await getMe(next.accessToken).expect(200);
    });

    it('при повторном использовании токена отзывает и выданный взамен', async () => {
      const { tokens } = await register();
      const res = await refresh(tokens.refreshToken).expect(200);
      const next = res.body as Tokens;

      await refresh(tokens.refreshToken).expect(401);
      await refresh(next.refreshToken).expect(401);
    });

    it('отвечает 401 на неизвестный токен', async () => {
      await refresh('not-a-refresh-token').expect(401);
    });

    it('не принимает access-токен вместо refresh-токена', async () => {
      const { tokens } = await register();

      await refresh(tokens.accessToken).expect(401);
    });

    it('отвечает 400 без токена', async () => {
      await post('/auth/refresh', {}).expect(400);
    });
  });
});
