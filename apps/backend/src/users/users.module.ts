import { Module } from '@nestjs/common';
import { CreateUserHandler } from './commands/create-user.handler.js';
import { GetUserByIdHandler } from './queries/get-user-by-id.handler.js';

// Только CQRS-обработчики: другие модули обращаются сюда через шины
@Module({
  providers: [CreateUserHandler, GetUserByIdHandler],
})
export class UsersModule {}
