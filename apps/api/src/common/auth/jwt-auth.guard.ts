import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import type { GatewayUser } from './authenticated-user';
import { AuthService } from '../../modules/auth/auth.service';
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}
  canActivate(context: ExecutionContext) {
    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: GatewayUser }>();
    const [kind, token] = request.headers.authorization?.split(' ') ?? [];
    if (kind !== 'Bearer' || !token)
      throw new UnauthorizedException('Bearer token is required');
    request.user = this.auth.verifyAccessToken(token);
    return true;
  }
}
