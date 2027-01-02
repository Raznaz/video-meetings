import { ConflictException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { CreateUserCommand } from './create-user.command.js';
import { CreateUserHandler } from './create-user.handler.js';

describe('CreateUserHandler', () => {
  const create = vi.fn();
  const handler = new CreateUserHandler({
    user: { create },
  } as unknown as PrismaService);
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
});
