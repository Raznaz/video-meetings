import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';

// База разработки общая, поэтому у каждого запуска свой домен: после тестов
// удаляются только созданные им пользователи, их встречи уходят каскадом.
const EMAIL_DOMAIN = `e2e-${randomUUID()}.test`;

const STARTS_AT = '2030-05-20T14:30:00.000Z';

interface User {
  id: string;
  token: string;
}

interface Meeting {
  id: string;
  title: string;
  description: string | null;
  startsAt: string;
  ownerId: string;
  createdAt: string;
}

describe('Meetings (e2e)', () => {
  let app: INestApplication<App>;

  // Пользователь на каждый тест свой: списки встреч не пересекаются
  const newUser = async (): Promise<User> => {
    const res = await request(app.getHttpServer())
      .post('/auth/register')
      // TODO(security): пароль из 3 цифр временный, см. docs/follow-ups.md
      .send({ email: `user-${randomUUID()}@${EMAIL_DOMAIN}`, password: '123' })
      .expect(201);
    const { accessToken } = res.body as { accessToken: string };
    const me = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    return { id: (me.body as { id: string }).id, token: accessToken };
  };

  const auth = (req: request.Test, token?: string) =>
    token ? req.set('Authorization', `Bearer ${token}`) : req;

  const postMeeting = (body: object, token?: string) =>
    auth(request(app.getHttpServer()).post('/meetings').send(body), token);

  const getMeetings = (token?: string) =>
    auth(request(app.getHttpServer()).get('/meetings'), token);

  const getMeeting = (id: string, token?: string) =>
    auth(request(app.getHttpServer()).get(`/meetings/${id}`), token);

  const createMeeting = async (user: User, fields: object = {}) => {
    const res = await postMeeting(
      { title: 'Планёрка', startsAt: STARTS_AT, ...fields },
      user.token,
    ).expect(201);
    return res.body as Meeting;
  };

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    const prisma = app.get(PrismaService);
    await prisma.$executeRaw`
      DELETE FROM "TokenFamily" WHERE "userId" IN (
        SELECT id FROM "User" WHERE email LIKE ${`%@${EMAIL_DOMAIN}`})`;
    await prisma.$executeRaw`
      DELETE FROM "User" WHERE email LIKE ${`%@${EMAIL_DOMAIN}`}`;
    await app.close();
  });

  describe('POST /meetings', () => {
    it('создаёт встречу и отвечает 201', async () => {
      const user = await newUser();

      const meeting = await createMeeting(user, {
        description: 'Обсуждаем релиз',
      });

      expect(meeting).toEqual({
        id: expect.any(String) as string,
        title: 'Планёрка',
        description: 'Обсуждаем релиз',
        startsAt: STARTS_AT,
        ownerId: user.id,
        createdAt: expect.any(String) as string,
      });
    });

    it('без description сохраняет null', async () => {
      const meeting = await createMeeting(await newUser());

      expect(meeting.description).toBeNull();
    });

    it('обрезает пробелы вокруг title', async () => {
      const meeting = await createMeeting(await newUser(), {
        title: '  Ретро  ',
      });

      expect(meeting.title).toBe('Ретро');
    });

    it('принимает дату со смещением и возвращает её в UTC', async () => {
      const meeting = await createMeeting(await newUser(), {
        startsAt: '2030-05-20T17:30:00+03:00',
      });

      expect(meeting.startsAt).toBe(STARTS_AT);
    });

    it('берёт владельца из токена, а не из тела запроса', async () => {
      const user = await newUser();
      const other = await newUser();

      const meeting = await createMeeting(user, { ownerId: other.id });

      expect(meeting.ownerId).toBe(user.id);
    });

    it.each([
      ['нет title', { startsAt: STARTS_AT }],
      ['пустой title', { title: '', startsAt: STARTS_AT }],
      ['title из пробелов', { title: '   ', startsAt: STARTS_AT }],
      [
        'title длиннее 200 символов',
        { title: 'a'.repeat(201), startsAt: STARTS_AT },
      ],
      ['title числом', { title: 1, startsAt: STARTS_AT }],
      ['нет startsAt', { title: 'Планёрка' }],
      ['startsAt не дата', { title: 'Планёрка', startsAt: 'завтра' }],
      [
        'startsAt без часового пояса',
        { title: 'Планёрка', startsAt: '2030-05-20T14:30:00' },
      ],
      [
        'description числом',
        { title: 'Планёрка', startsAt: STARTS_AT, description: 1 },
      ],
      [
        'description длиннее 2000 символов',
        {
          title: 'Планёрка',
          startsAt: STARTS_AT,
          description: 'a'.repeat(2001),
        },
      ],
    ])('отвечает 400: %s', async (_name, body) => {
      const user = await newUser();

      await postMeeting(body, user.token).expect(400);
    });

    it('отвечает 401 без токена', async () => {
      await postMeeting({ title: 'Планёрка', startsAt: STARTS_AT }).expect(401);
    });

    it('отвечает 401 на неверный токен', async () => {
      await postMeeting(
        { title: 'Планёрка', startsAt: STARTS_AT },
        'not-a-token',
      ).expect(401);
    });
  });

  describe('GET /meetings', () => {
    it('возвращает только свои встречи, ближайшие первыми', async () => {
      const user = await newUser();
      const later = await createMeeting(user, {
        startsAt: '2030-06-01T10:00:00.000Z',
      });
      const sooner = await createMeeting(user);
      await createMeeting(await newUser());

      const res = await getMeetings(user.token).expect(200);

      expect(res.body).toEqual([sooner, later]);
    });

    it('возвращает пустой массив, если встреч нет', async () => {
      const user = await newUser();

      const res = await getMeetings(user.token).expect(200);

      expect(res.body).toEqual([]);
    });

    it('отвечает 401 без токена', async () => {
      await getMeetings().expect(401);
    });
  });

  describe('GET /meetings/:id', () => {
    it('возвращает свою встречу', async () => {
      const user = await newUser();
      const meeting = await createMeeting(user);

      const res = await getMeeting(meeting.id, user.token).expect(200);

      expect(res.body).toEqual(meeting);
    });

    it('отвечает 403 на чужую встречу и не отдаёт её данные', async () => {
      const meeting = await createMeeting(await newUser());
      const stranger = await newUser();

      const res = await getMeeting(meeting.id, stranger.token).expect(403);

      expect(JSON.stringify(res.body)).not.toContain(meeting.title);
    });

    // Сообщение проверяется, чтобы не принять за успех 404 от
    // несуществующего маршрута
    it.each([
      ['несуществующий id', randomUUID()],
      ['id не в формате UUID', 'abc'],
    ])('отвечает 404: %s', async (_name, id) => {
      const user = await newUser();

      const res = await getMeeting(id, user.token).expect(404);

      expect(res.body).toMatchObject({ message: 'Meeting not found' });
    });

    it('отвечает 401 без токена', async () => {
      await getMeeting(randomUUID()).expect(401);
    });
  });
});
