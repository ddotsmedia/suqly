import { ForbiddenException } from '@nestjs/common';
import { StaffGuard, isStaff } from './staff.guard';

const ctx = (user: unknown) => ({ switchToHttp: () => ({ getRequest: () => ({ user }) }) }) as any;

describe('StaffGuard', () => {
  it.each(['admin', 'moderator', 'staff'])('lets %s in', (role) => {
    expect(new StaffGuard().canActivate(ctx({ id: 1, role }))).toBe(true);
  });

  it.each(['buyer', 'seller', 'merchant', undefined])('blocks %p', (role) => {
    expect(() => new StaffGuard().canActivate(ctx({ id: 1, role }))).toThrow(ForbiddenException);
  });

  it('blocks a request with no user', () => {
    expect(isStaff(undefined)).toBe(false);
  });
});
