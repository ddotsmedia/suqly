import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

// Lets anyone through; when a valid token is sent, req.user is set (for owner-only extras).
@Injectable()
export class OptionalJwtGuard extends AuthGuard('jwt') {
  handleRequest<TUser = any>(_err: unknown, user: TUser): TUser {
    return (user || null) as TUser;
  }
}
