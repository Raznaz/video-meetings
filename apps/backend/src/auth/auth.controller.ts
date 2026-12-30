import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { CurrentUser, Public } from '@nestjs/authentication';
import type { AuthUser } from './auth-user.js';
import {
  type Credentials,
  loginSchema,
  refreshSchema,
  registerSchema,
} from './auth.schemas.js';
import { LoginCommand } from './commands/login.command.js';
import { RefreshTokensCommand } from './commands/refresh-tokens.command.js';
import { RegisterUserCommand } from './commands/register-user.command.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly commandBus: CommandBus) {}

  @Public()
  @Post('register')
  register(@Body({ schema: registerSchema }) body: Credentials) {
    return this.commandBus.execute(
      new RegisterUserCommand(body.email, body.password),
    );
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  login(@Body({ schema: loginSchema }) body: Credentials) {
    return this.commandBus.execute(new LoginCommand(body.email, body.password));
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  refresh(@Body({ schema: refreshSchema }) body: { refreshToken: string }) {
    return this.commandBus.execute(new RefreshTokensCommand(body.refreshToken));
  }

  // пользователя уже загрузил JwtAuth через GetUserByIdQuery
  @Get('me')
  me(@CurrentUser() user: AuthUser): AuthUser {
    return user;
  }
}
