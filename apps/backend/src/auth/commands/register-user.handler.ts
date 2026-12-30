import { ConflictException } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { toTokenPair } from '../token-pair.js';
import { RegisterUserCommand } from './register-user.command.js';

@CommandHandler(RegisterUserCommand)
export class RegisterUserHandler implements ICommandHandler<RegisterUserCommand> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async execute({ email, password }: RegisterUserCommand) {
    const { id } = await this.createUser(email, password);
    return toTokenPair(await this.tokens.issue(id, { method: 'password' }));
  }

  private async createUser(email: string, password: string) {
    const passwordHash = await this.passwordHasher.hash(password);

    try {
      return await this.prisma.user.create({
        data: { email, passwordHash },
        select: { id: true },
      });
    } catch (error) {
      // уникальный индекс, а не предварительный поиск: тот пропускает гонку
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Email is already registered');
      }
      throw error;
    }
  }
}
