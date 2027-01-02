import { Query } from '@nestjs/cqrs';
import type { User } from '../user.js';

export class GetUserByIdQuery extends Query<User | null> {
  constructor(readonly id: string) {
    super();
  }
}
