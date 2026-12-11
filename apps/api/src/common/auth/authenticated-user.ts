import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
export type GatewayUser = { id: string; email: string };
type AuthRequest = Request & { user: GatewayUser };
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): GatewayUser =>
    context.switchToHttp().getRequest<AuthRequest>().user,
);
