---
title: Map API Responses to Response Types
impact: MEDIUM
impactDescription: Explicit mapping prevents accidental data exposure and keeps the API contract stable
tags: api, dto, serialization
---

## Map API Responses to Response Types

Never return ORM entities or rows from controllers or services. Map them to a response type that lists every field the client receives, so a new column stays private until someone adds it on purpose.

**Incorrect (returning the database row):**

```typescript
@Get(':id')
findOne(@Param('id') id: string) {
  // Prisma returns a plain object: passwordHash goes to the client
  return this.prisma.user.findUniqueOrThrow({ where: { id } });
}
```

**Correct (explicit allow-list mapping):**

```typescript
export class UserResponseDto {
  readonly id: string;
  readonly email: string;
  readonly name: string;

  constructor(user: UserResponseDto) {
    // Assign field by field: Object.assign would copy passwordHash too
    this.id = user.id;
    this.email = user.email;
    this.name = user.name;
  }
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findOne(id: string): Promise<UserResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, name: true },
    });
    if (!user) throw new NotFoundException();
    return new UserResponseDto(user);
  }
}
```

Reference: [NestJS Serialization](https://docs.nestjs.com/techniques/serialization)
