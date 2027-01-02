import { Query } from '@nestjs/cqrs';

// passwordHash отдаётся только для проверки пароля при входе
export class FindUserByEmailQuery extends Query<{
  id: string;
  passwordHash: string;
} | null> {
  constructor(readonly email: string) {
    super();
  }
}
