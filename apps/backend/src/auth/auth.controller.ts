import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { CurrentUser, Public, TokenService } from '@nestjs/authentication';
import {
  type Credentials,
  loginSchema,
  refreshSchema,
  registerSchema,
} from './auth.schemas.js';
import { type AuthUser, UsersService } from './users.service.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly users: UsersService,
    private readonly tokens: TokenService,
  ) {}

  @Public()
  @Post('register')
  async register(@Body({ schema: registerSchema }) body: Credentials) {
    const user = await this.users.create(body.email, body.password);
    return this.issue(user);
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(@Body({ schema: loginSchema }) body: Credentials) {
    const user = await this.users.verifyCredentials(body.email, body.password);
    if (!user) throw new UnauthorizedException('Invalid email or password');
    return this.issue(user);
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  async refresh(
    @Body({ schema: refreshSchema }) body: { refreshToken: string },
  ) {
    return this.pair(await this.tokens.refresh(body.refreshToken));
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser): AuthUser {
    return user;
  }

  private async issue(user: AuthUser) {
    return this.pair(await this.tokens.issue(user.id, { method: 'password' }));
  }

  private pair({
    accessToken,
    refreshToken,
  }: {
    accessToken: string;
    refreshToken: string;
  }) {
    return { accessToken, refreshToken };
  }
}
