import { Command } from '@nestjs/cqrs';
import type { TokenPair } from '../token-pair.js';

export class RefreshTokensCommand extends Command<TokenPair> {
  constructor(readonly refreshToken: string) {
    super();
  }
}
