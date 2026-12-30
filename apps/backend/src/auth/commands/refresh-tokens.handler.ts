import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import { TokenService } from '@nestjs/authentication';
import { toTokenPair } from '../token-pair.js';
import { RefreshTokensCommand } from './refresh-tokens.command.js';

@CommandHandler(RefreshTokensCommand)
export class RefreshTokensHandler implements ICommandHandler<RefreshTokensCommand> {
  constructor(private readonly tokens: TokenService) {}

  async execute({ refreshToken }: RefreshTokensCommand) {
    return toTokenPair(await this.tokens.refresh(refreshToken));
  }
}
