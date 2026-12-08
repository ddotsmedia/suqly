import { JwtService } from '@nestjs/jwt';
import { BadRequestException, ConflictException, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { verifyGoogleIdToken } from './google';

jest.mock('./google', () => ({
  googleClientId: () => process.env.GOOGLE_CLIENT_ID || '',
  verifyGoogleIdToken: jest.fn(),
}));
const verifyMock = verifyGoogleIdToken as jest.Mock;

// "Continue with Google": linking by verified email, new accounts, and the refusals.
describe('AuthService.signInWithGoogle', () => {
  const jwt = new JwtService({ secret: 'google-test-secret-0123456789abcdef', signOptions: { expiresIn: '7d' } });
  let rows: any[];
  let users: any;
  let service: AuthService;
  const profile = { sub: 'g-1', email: 'sara@gmail.com', name: 'Sara' };

  beforeEach(() => {
    process.env.JWT_SECRET = 'google-test-secret-0123456789abcdef';
    process.env.GOOGLE_CLIENT_ID = 'client.apps.googleusercontent.com';
    verifyMock.mockReset().mockResolvedValue(profile);
    rows = [];
    users = {
      findOne: jest.fn(async ({ where }: any) => rows.find((u) => Object.entries(where).every(([k, v]) => u[k] === v)) ?? null),
      createQueryBuilder: jest.fn(() => {
        let email = '';
        const qb: any = {
          where: (_s: string, p: any) => ((email = p.email), qb),
          orderBy: () => qb,
          getOne: async () => rows.find((u) => u.email.toLowerCase() === email) ?? null,
        };
        return qb;
      }),
      exist: jest.fn(async ({ where }: any) => rows.some((u) => u.username === where.username)),
      create: jest.fn((v: any) => v),
      save: jest.fn(async (u: any) => {
        if (!u.id) {
          u.id = rows.length + 1;
          rows.push(u);
        }
        return u;
      }),
    };
    service = new AuthService(users, jwt, { sendOtp: jest.fn() } as any, {} as any);
  });

  it('creates a verified buyer account for a new Google user', async () => {
    const res = await service.signInWithGoogle('token');
    expect(res.created).toBe(true);
    expect(rows[0]).toMatchObject({ email: 'sara@gmail.com', googleSub: 'g-1', emailVerified: true, role: 'buyer', username: 'user_sara', displayName: 'Sara', termsAccepted: true });
    expect((jwt.decode(res.token) as any).sub).toBe(1);
    const again = await service.signInWithGoogle('token');
    expect(again.created).toBeUndefined();
    expect(rows).toHaveLength(1);
  });

  it('links to an existing account with the same verified email', async () => {
    rows.push({ id: 7, email: 'Sara@Gmail.com', username: 'user_971501234567', emailVerified: true, role: 'buyer', googleSub: null, displayName: null });
    const res = await service.signInWithGoogle('token');
    expect(res.created).toBeUndefined();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: 7, googleSub: 'g-1', displayName: 'Sara' });
    expect((jwt.decode(res.token) as any).sub).toBe(7);
  });

  it('does not link an account whose email was never verified', async () => {
    rows.push({ id: 8, email: 'sara@gmail.com', username: 'x', emailVerified: false, role: 'buyer', googleSub: null });
    await expect(service.signInWithGoogle('token')).rejects.toBeInstanceOf(ConflictException);
    expect(rows[0].googleSub).toBeNull();
  });

  it('refuses an email already linked to a different Google account', async () => {
    rows.push({ id: 9, email: 'sara@gmail.com', username: 'x', emailVerified: true, role: 'buyer', googleSub: 'g-other' });
    await expect(service.signInWithGoogle('token')).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('refuses suspended accounts and bad tokens, and is off without a client id', async () => {
    rows.push({ id: 10, email: 'sara@gmail.com', username: 'x', emailVerified: true, role: 'buyer', googleSub: 'g-1', suspendedAt: new Date() });
    await expect(service.signInWithGoogle('token')).rejects.toBeInstanceOf(ForbiddenException);
    verifyMock.mockResolvedValueOnce(null);
    await expect(service.signInWithGoogle('bad')).rejects.toBeInstanceOf(UnauthorizedException);
    process.env.GOOGLE_CLIENT_ID = '';
    await expect(service.signInWithGoogle('token')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('never gives a staff session: the token has no two-step claim', async () => {
    rows.push({ id: 11, email: 'sara@gmail.com', username: 'admin', emailVerified: true, role: 'admin', googleSub: 'g-1' });
    const res = await service.signInWithGoogle('token');
    expect((jwt.decode(res.token) as any).mfa).toBeUndefined();
  });
});
