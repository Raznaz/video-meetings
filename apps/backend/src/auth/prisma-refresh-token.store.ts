import { Injectable } from '@nestjs/common';
import {
  AuthenticationStorage,
  type RefreshTokenRecord,
  type RefreshTokenStore,
} from '@nestjs/authentication';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class PrismaRefreshTokenStore implements RefreshTokenStore {
  constructor(
    private readonly prisma: PrismaService,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ refreshTokens: this });
  }

  async getRefreshToken(id: string): Promise<RefreshTokenRecord | undefined> {
    const token = await this.prisma.refreshToken.findUnique({
      where: { id },
      include: { family: true },
    });
    if (!token) return undefined;

    const { family, usedAt, claims, ...rest } = token;
    return {
      ...rest,
      userId: family.userId,
      familyExpiresAt: family.expiresAt,
      ...(usedAt && { usedAt }),
      ...(claims !== null && {
        claims: claims as Record<string, unknown>,
      }),
    };
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    const { userId, familyId, familyExpiresAt, claims, ...token } = record;

    // заодно удаляем истёкшие семьи этого пользователя
    await this.prisma.tokenFamily.deleteMany({
      where: { userId, expiresAt: { lte: record.createdAt } },
    });
    await this.prisma.refreshToken.create({
      data: {
        ...token,
        claims: claims as Prisma.InputJsonObject | undefined,
        family: {
          connectOrCreate: {
            where: { id: familyId },
            create: { id: familyId, userId, expiresAt: familyExpiresAt },
          },
        },
      },
    });
  }

  async markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    // одно условное обновление: из параллельных запросов выиграет один
    const { count } = await this.prisma.refreshToken.updateMany({
      where: { id, usedAt: null },
      data: { usedAt: at },
    });
    return count === 1;
  }

  async revokeRefreshTokenFamily(familyId: string): Promise<void> {
    await this.prisma.tokenFamily.updateMany({
      where: { id: familyId },
      data: { revokedAt: new Date() },
    });
  }

  async isRefreshTokenFamilyRevoked(familyId: string): Promise<boolean> {
    const family = await this.prisma.tokenFamily.findUnique({
      where: { id: familyId },
    });
    return Boolean(family?.revokedAt);
  }

  async revokeUserRefreshTokens(userId: string): Promise<void> {
    await this.prisma.tokenFamily.updateMany({
      where: { userId },
      data: { revokedAt: new Date() },
    });
  }
}
