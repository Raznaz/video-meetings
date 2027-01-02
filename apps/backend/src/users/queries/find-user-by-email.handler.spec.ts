import type { PrismaService } from '../../prisma/prisma.service.js';
import { FindUserByEmailHandler } from './find-user-by-email.handler.js';
import { FindUserByEmailQuery } from './find-user-by-email.query.js';

describe('FindUserByEmailHandler', () => {
  const findUnique = vi.fn();
  const handler = new FindUserByEmailHandler({
    user: { findUnique },
  } as unknown as PrismaService);

  it('запрашивает только id и passwordHash', async () => {
    await handler.execute(new FindUserByEmailQuery('a@b.test'));

    expect(findUnique).toHaveBeenCalledWith({
      where: { email: 'a@b.test' },
      select: { id: true, passwordHash: true },
    });
  });
});
