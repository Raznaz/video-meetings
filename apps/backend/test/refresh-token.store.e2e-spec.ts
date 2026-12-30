import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import type { RefreshTokenRecord } from '@nestjs/authentication';
import { authenticationStoreContract } from '@nestjs/authentication/testing';
import { AppModule } from './../src/app.module.js';
import { PrismaRefreshTokenStore } from './../src/auth/prisma-refresh-token.store.js';
import { PrismaService } from './../src/prisma/prisma.service.js';

// Набор проверок от @nestjs/authentication для своего хранилища refresh-токенов
describe('PrismaRefreshTokenStore (e2e)', () => {
  let app: INestApplication;
  const userIds = new Set<string>();

  const createStores = () => {
    const store = app.get(PrismaRefreshTokenStore);
    const save = store.saveRefreshToken.bind(store);

    return {
      refreshTokens: Object.assign(Object.create(store), {
        // запоминаем созданное, чтобы убрать за собой из общей базы
        saveRefreshToken: (record: RefreshTokenRecord) => {
          userIds.add(record.userId);
          return save(record);
        },
      }) as PrismaRefreshTokenStore,
    };
  };

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.get(PrismaService).tokenFamily.deleteMany({
      where: { userId: { in: [...userIds] } },
    });
    await app.close();
  });

  const cases = authenticationStoreContract(createStores).filter(
    (testCase) => testCase.contract === 'refreshTokens',
  );

  it.each(cases)('$name', async (testCase) => {
    await testCase.run();
  });
});
