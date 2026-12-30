import { UnauthorizedException } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { PrismaService } from '../../prisma/prisma.service.js';
import { toTokenPair } from '../token-pair.js';
import { LoginCommand } from './login.command.js';

// Команда, а не запрос: вход сохраняет новый refresh-токен
@CommandHandler(LoginCommand)
export class LoginHandler implements ICommandHandler<LoginCommand> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async execute({ email, password }: LoginCommand) {
    const found = await this.prisma.user.findUnique({ where: { email } });
    // для неизвестного email проверяется фиктивный хеш: время ответа то же
    const valid = await this.passwordHasher.verify(
      password,
      found?.passwordHash,
    );
    // неверный email или пароль — без различия между ними
    if (!valid || !found) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return toTokenPair(
      await this.tokens.issue(found.id, { method: 'password' }),
    );
  }
}
