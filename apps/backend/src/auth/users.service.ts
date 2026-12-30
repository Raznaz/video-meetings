import { ConflictException, Injectable } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** Пользователь без passwordHash: только это можно отдавать наружу */
export interface AuthUser {
  id: string;
  email: string;
}

const publicFields = { id: true, email: true } as const;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async create(email: string, password: string): Promise<AuthUser> {
    const passwordHash = await this.passwordHasher.hash(password);

    try {
      return await this.prisma.user.create({
        data: { email, passwordHash },
        select: publicFields,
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

  /** null, если неверен email или пароль — без различия между ними */
  async verifyCredentials(
    email: string,
    password: string,
  ): Promise<AuthUser | null> {
    const found = await this.prisma.user.findUnique({ where: { email } });
    // для неизвестного email проверяется фиктивный хеш: время ответа то же
    const valid = await this.passwordHasher.verify(
      password,
      found?.passwordHash,
    );

    return valid && found ? { id: found.id, email: found.email } : null;
  }

  findById(id: string): Promise<AuthUser | null> {
    return this.prisma.user.findUnique({
      where: { id },
      select: publicFields,
    });
  }
}
