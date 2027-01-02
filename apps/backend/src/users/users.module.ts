import { Module } from '@nestjs/common';
import { GetUserByIdHandler } from './queries/get-user-by-id.handler.js';

// Только CQRS-обработчики: другие модули обращаются сюда через шины
@Module({
  providers: [GetUserByIdHandler],
})
export class UsersModule {}
