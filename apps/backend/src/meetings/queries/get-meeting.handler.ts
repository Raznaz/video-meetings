import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { PrismaService } from '../../prisma/prisma.service.js';
import { meetingSelect } from '../meeting.js';
import { GetMeetingQuery } from './get-meeting.query.js';

@QueryHandler(GetMeetingQuery)
export class GetMeetingHandler implements IQueryHandler<GetMeetingQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute({ id, userId }: GetMeetingQuery) {
    const meeting = await this.prisma.meeting.findUnique({
      where: { id },
      select: meetingSelect,
    });

    if (!meeting) {
      throw new NotFoundException('Meeting not found');
    }
    if (meeting.ownerId !== userId) {
      throw new ForbiddenException('You do not have access to this meeting');
    }
    return meeting;
  }
}
