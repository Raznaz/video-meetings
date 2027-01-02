import { Injectable } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import type { User } from '../users/user.js';
import { GetUserByIdQuery } from '../users/queries/get-user-by-id.query.js';

@Injectable()
export class JwtAuth extends JwtBearerProvider<User> {
  constructor(
    private readonly queryBus: QueryBus,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  // пользователь читается из базы на каждом запросе: удалённый теряет доступ
  validate({ sub }: JwtClaims) {
    return sub ? this.queryBus.execute(new GetUserByIdQuery(sub)) : null;
  }
}
