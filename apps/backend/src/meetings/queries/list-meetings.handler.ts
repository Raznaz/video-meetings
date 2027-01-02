import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { PrismaService } from '../../prisma/prisma.service.js';
import { meetingSelect } from '../meeting.js';
import { ListMeetingsQuery } from './list-meetings.query.js';

@QueryHandler(ListMeetingsQuery)
export class ListMeetingsHandler implements IQueryHandler<ListMeetingsQuery> {
  constructor(private readonly prisma: PrismaService) {}

  execute({ ownerId }: ListMeetingsQuery) {
    return this.prisma.meeting.findMany({
      where: { ownerId },
      orderBy: { startsAt: 'asc' },
      select: meetingSelect,
    });
  }
}
