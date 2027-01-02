import { Command } from '@nestjs/cqrs';
import type { Meeting } from '../meeting.js';
import type { CreateMeeting } from '../meetings.schemas.js';

export class CreateMeetingCommand extends Command<Meeting> {
  constructor(
    readonly ownerId: string,
    readonly data: CreateMeeting,
  ) {
    super();
  }
}
