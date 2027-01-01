import { CanActivate, ExecutionContext, Injectable, HttpException, HttpStatus } from '@nestjs/common';

@Injectable()
export class RateLimitGuard implements CanActivate {
  private requestCounts = new Map<string, { count: number; resetTime: number }>();
  private readonly LIMIT_PER_MIN = 100;
  private readonly USER_LIMIT_PER_MIN = 50;
  private readonly SKIP_PATHS = ['/health', '/api/docs'];
  // Stricter per-IP, per-minute limits on endpoints that send SMS/email, check credentials or verify codes
  private readonly AUTH_LIMITS: Record<string, number> = {
    '/auth/login': 5,
    '/auth/verify-otp': 10,
    '/auth/login-email': 10,
    '/contact': 20, // POST /listings/:id/contact (seller phone reveal)
    '/auth/google': 10,
    '/auth/login-admin': 5,
    '/auth/register': 5,
    '/auth/resend-verification': 3,
    '/auth/verify-email': 10,
    '/auth/forgot-password': 3,
    '/auth/reset-password': 10,
    '/auth/add-email': 5,
    // Two-step sign-in: each try is a guess at a 6-digit code.
    '/auth/mfa/setup': 5,
    '/auth/mfa/enable': 5,
    '/auth/mfa/disable': 5,
    '/auth/mfa/recovery-codes': 5,
    '/messages/photo': 10,
    '/report': 5,
    '/import/csv': 10,
    '/questions': 10,
    '/respond': 10,
    '/wanted': 10,
    '/referrals/claim': 5,
    // Many phones share one address on UAE mobile networks, so link opens get more room.
    '/track/open': 60,
    '/track/claim': 10,
    '/video/start': 10,
    '/ai/draft': 5,
    '/profile/cv': 5,
  };

  canActivate(context: ExecutionContext): boolean {
    // Global guards also run for Socket.io events, which have no HTTP path; limiting them here
    // crashed every chat message. Sockets are authenticated in the gateway instead.
    if (context.getType() !== 'http') return true;
    const request = context.switchToHttp().getRequest();
    const { path, ip } = request;

    if (this.SKIP_PATHS.some(p => path.includes(p))) {
      return true;
    }

    // Per-route limits guard writes (sign-in, posting, reporting); reads use the general limit.
    // Meta delivers all sellers' messages from a few addresses; each delivery is signature-checked.
    if (path === '/webhooks/whatsapp') return true;

    const authLimit = request.method === 'GET' ? undefined : Object.entries(this.AUTH_LIMITS).find(([p]) => path.endsWith(p))?.[1];
    const base = request.user?.id ? `user:${request.user.id}` : `ip:${ip}`;
    const key = authLimit ? `${base}:${path}` : base;
    const limit = authLimit ?? (request.user ? this.USER_LIMIT_PER_MIN : this.LIMIT_PER_MIN);
    const now = Date.now();

    if (this.requestCounts.size > 10000) {
      for (const [k, r] of this.requestCounts) {
        if (now > r.resetTime) this.requestCounts.delete(k);
      }
    }

    let record = this.requestCounts.get(key);

    if (!record || now > record.resetTime) {
      record = { count: 1, resetTime: now + 60000 };
    } else {
      record.count++;
      if (record.count > limit) {
        throw new HttpException('Too many requests', HttpStatus.TOO_MANY_REQUESTS);
      }
    }

    this.requestCounts.set(key, record);
    return true;
  }
}
