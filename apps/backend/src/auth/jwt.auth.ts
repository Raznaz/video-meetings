import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import { type AuthUser, UsersService } from './users.service.js';

@Injectable()
export class JwtAuth extends JwtBearerProvider<AuthUser> {
  constructor(
    private readonly users: UsersService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  // пользователь читается из базы на каждом запросе: удалённый теряет доступ
  validate({ sub }: JwtClaims) {
    return sub ? this.users.findById(sub) : null;
  }
}
