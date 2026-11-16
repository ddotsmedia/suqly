import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

// Roles allowed into admin and moderation tools. Admin sign-in (POST /auth/login-admin)
// accepts admin and moderator; 'staff' is kept for older accounts.
export const STAFF_ROLES = ['admin', 'moderator', 'staff'];

export function isStaff(user: { role?: string } | undefined | null): boolean {
  return !!user && STAFF_ROLES.includes(String(user.role));
}

// Use after JwtGuard: @UseGuards(JwtGuard, StaffGuard)
@Injectable()
export class StaffGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    if (!isStaff(req.user)) throw new ForbiddenException('Admin access required');
    return true;
  }
}
