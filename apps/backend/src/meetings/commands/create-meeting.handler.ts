import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import { PrismaService } from '../../prisma/prisma.service.js';
import { meetingSelect } from '../meeting.js';
import { CreateMeetingCommand } from './create-meeting.command.js';

@CommandHandler(CreateMeetingCommand)
export class CreateMeetingHandler implements ICommandHandler<CreateMeetingCommand> {
  constructor(private readonly prisma: PrismaService) {}

  execute({ ownerId, data }: CreateMeetingCommand) {
    return this.prisma.meeting.create({
      data: { ...data, ownerId },
      select: meetingSelect,
    });
  }
}
