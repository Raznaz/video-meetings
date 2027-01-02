import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { CurrentUser } from '@nestjs/authentication';
import type { User } from '../users/user.js';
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
    @CurrentUser() user: User,
    @Body({ schema: createMeetingSchema }) body: CreateMeeting,
  ) {
    return this.commandBus.execute(new CreateMeetingCommand(user.id, body));
  }

  @Get()
  findAll(@CurrentUser() user: User) {
    return this.queryBus.execute(new ListMeetingsQuery(user.id));
  }

  @Get(':id')
  findOne(@CurrentUser() user: User, @Param('id') id: string) {
    return this.queryBus.execute(new GetMeetingQuery(id, user.id));
  }
}
