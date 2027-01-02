import { Query } from '@nestjs/cqrs';
import type { Meeting } from '../meeting.js';

export class GetMeetingQuery extends Query<Meeting> {
  constructor(
    readonly id: string,
    readonly userId: string,
  ) {
    super();
  }
}
