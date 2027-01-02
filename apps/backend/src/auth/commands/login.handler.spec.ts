import { UnauthorizedException } from '@nestjs/common';
import type { QueryBus } from '@nestjs/cqrs';
import type { PasswordHasher, TokenService } from '@nestjs/authentication';
import { LoginCommand } from './login.command.js';
import { LoginHandler } from './login.handler.js';

describe('LoginHandler', () => {
  const execute = vi.fn().mockResolvedValue(null);
  const verify = vi.fn().mockResolvedValue(false);
  const issue = vi.fn();
  const handler = new LoginHandler(
    { execute } as unknown as QueryBus,
    { verify } as unknown as PasswordHasher,
    { issue } as unknown as TokenService,
  );

  it('для неизвестного email проверяет пароль против фиктивного хеша', async () => {
    await expect(
      handler.execute(new LoginCommand('a@b.test', '123')),
    ).rejects.toThrow(new UnauthorizedException('Invalid email or password'));

    expect(verify).toHaveBeenCalledWith('123', undefined);
    expect(issue).not.toHaveBeenCalled();
  });
});
