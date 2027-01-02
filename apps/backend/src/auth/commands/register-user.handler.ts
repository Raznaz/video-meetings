import { CommandBus, CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { CreateUserCommand } from '../../users/commands/create-user.command.js';
import { toTokenPair } from '../token-pair.js';
import { RegisterUserCommand } from './register-user.command.js';

@CommandHandler(RegisterUserCommand)
export class RegisterUserHandler implements ICommandHandler<RegisterUserCommand> {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async execute({ email, password }: RegisterUserCommand) {
    const passwordHash = await this.passwordHasher.hash(password);
    const { id } = await this.commandBus.execute(
      new CreateUserCommand(email, passwordHash),
    );
    return toTokenPair(await this.tokens.issue(id, { method: 'password' }));
  }
}
