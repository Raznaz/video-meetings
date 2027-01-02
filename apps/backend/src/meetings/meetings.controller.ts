import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { CurrentUser } from '@nestjs/authentication';
import type { AuthUser } from '../auth/auth-user.js';
import { CreateMeetingCommand } from './commands/create-meeting.command.js';
import { type CreateMeeting, createMeetingSchema } from './meetings.schemas.js';
import { GetMeetingQuery } from './queries/get-meeting.query.js';
import { ListMeetingsQuery } from './queries/list-meetings.query.js';

// все маршруты закрыты глобальным guard из AuthModule: без токена будет 401
@Controller('meetings')
export class MeetingsController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body({ schema: createMeetingSchema }) body: CreateMeeting,
  ) {
    return this.commandBus.execute(new CreateMeetingCommand(user.id, body));
  }

  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.queryBus.execute(new ListMeetingsQuery(user.id));
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.queryBus.execute(new GetMeetingQuery(id, user.id));
  }
}
