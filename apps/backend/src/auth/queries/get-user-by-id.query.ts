import { Query } from '@nestjs/cqrs';
import type { AuthUser } from '../auth-user.js';

export class GetUserByIdQuery extends Query<AuthUser | null> {
  constructor(readonly id: string) {
    super();
  }
}
