import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CqrsModule } from '@nestjs/cqrs';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthController } from './auth.controller.js';
import { LoginHandler } from './commands/login.handler.js';
import { RefreshTokensHandler } from './commands/refresh-tokens.handler.js';
import { RegisterUserHandler } from './commands/register-user.handler.js';
import { JwtAuth } from './jwt.auth.js';
import { PrismaRefreshTokenStore } from './prisma-refresh-token.store.js';
import { GetUserByIdHandler } from './queries/get-user-by-id.handler.js';

@Module({
  imports: [
    CqrsModule.forRoot(),
    // подключает глобальный guard: всё закрыто, кроме помеченного @Public()
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        accessToken: {
          key: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
          ttl: '15m',
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    JwtAuth,
    PrismaRefreshTokenStore,
    RegisterUserHandler,
    LoginHandler,
    RefreshTokensHandler,
    GetUserByIdHandler,
  ],
})
export class AuthModule {}
