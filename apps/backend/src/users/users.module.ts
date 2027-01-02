import { Module } from '@nestjs/common';
import { CreateUserHandler } from './commands/create-user.handler.js';
import { FindUserByEmailHandler } from './queries/find-user-by-email.handler.js';
import { GetUserByIdHandler } from './queries/get-user-by-id.handler.js';

// Только CQRS-обработчики: другие модули обращаются сюда через шины
@Module({
  providers: [CreateUserHandler, FindUserByEmailHandler, GetUserByIdHandler],
})
export class UsersModule {}
