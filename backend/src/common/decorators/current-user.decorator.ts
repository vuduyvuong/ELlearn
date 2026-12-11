import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { IeltsLevel, PlanTier, Role } from '@prisma/client';

export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  plan: PlanTier;
  proExpiresAt: Date | null;
  ieltsLevel: IeltsLevel;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser | undefined => {
    const req = ctx.switchToHttp().getRequest<{ user?: AuthUser }>();
    return req.user;
  },
);
