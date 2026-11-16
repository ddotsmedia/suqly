import { HttpException } from '@nestjs/common';
import { RateLimitGuard } from './rate-limit.guard';

const ctx = (path: string, ip = '203.0.113.7') =>
  ({ getType: () => 'http', switchToHttp: () => ({ getRequest: () => ({ path, ip }) }) }) as any;

// Audit T5: credential and code endpoints get strict per-IP limits.
describe('RateLimitGuard auth limits', () => {
  const hit = (guard: RateLimitGuard, path: string, times: number, ip?: string) => {
    for (let i = 0; i < times; i++) guard.canActivate(ctx(path, ip));
  };

  it.each([
    ['/auth/login-email', 10],
    ['/auth/login-admin', 5],
    ['/auth/register', 5],
    ['/auth/resend-verification', 3],
    ['/auth/verify-email', 10],
    ['/auth/login', 5],
    ['/auth/verify-otp', 10],
  ])('%s allows %i requests per minute, then returns 429', (path, limit) => {
    const guard = new RateLimitGuard();
    hit(guard, path, limit);
    expect(() => guard.canActivate(ctx(path))).toThrow(HttpException);
  });

  it('counts each auth endpoint separately', () => {
    const guard = new RateLimitGuard();
    hit(guard, '/auth/login-admin', 5);
    expect(() => guard.canActivate(ctx('/auth/login-email'))).not.toThrow();
  });

  it('counts each IP separately', () => {
    const guard = new RateLimitGuard();
    hit(guard, '/auth/login-admin', 5, '198.51.100.1');
    expect(() => guard.canActivate(ctx('/auth/login-admin', '198.51.100.2'))).not.toThrow();
  });

  it('keeps the general limit for normal routes', () => {
    const guard = new RateLimitGuard();
    hit(guard, '/listings', 100);
    expect(() => guard.canActivate(ctx('/listings'))).toThrow(HttpException);
  });

  it('lets Socket.io events through (they have no HTTP path)', () => {
    const guard = new RateLimitGuard();
    const ws = { getType: () => 'ws', switchToHttp: () => ({ getRequest: () => ({}) }) } as any;
    expect(guard.canActivate(ws)).toBe(true);
  });
});
