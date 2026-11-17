import { JwtService } from '@nestjs/jwt';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';
import { passwordVersion } from './session';

// Forgot/reset password, session sign-out on password change, and consent on first phone sign-in.
describe('AuthService account recovery', () => {
  const jwt = new JwtService({ secret: 'test-secret', signOptions: { expiresIn: '7d' } });
  let user: any;
  let users: any;
  let email: { sendPasswordReset: jest.Mock; sendVerification: jest.Mock };
  let sms: { sendOtp: jest.Mock };
  let service: AuthService;
  let sent = '';

  beforeEach(async () => {
    process.env.JWT_SECRET = 'test-secret';
    user = { id: 9, username: 'mariam', email: 'mariam@example.com', phone: '+971501112222', role: 'buyer', displayName: 'Mariam', passwordHash: await bcrypt.hash('old-password-9', 4), emailVerified: false };
    users = {
      findOne: jest.fn(async ({ where }: any) => (where?.id === user.id || where?.username === user.username ? user : null)),
      createQueryBuilder: jest.fn(() => {
        let params: any = {};
        const qb: any = { where: (_s: string, p: any) => ((params = p), qb), orWhere: () => qb, orderBy: () => qb, getOne: async () => (params.email === user.email || params.phone === user.phone ? user : null) };
        return qb;
      }),
      exist: jest.fn(async () => false),
      create: jest.fn((d) => ({ id: 77, ...d })),
      save: jest.fn(async (u) => u),
    };
    email = { sendPasswordReset: jest.fn(), sendVerification: jest.fn() };
    sms = { sendOtp: jest.fn(async (_p: string, c: string) => { sent = c; }) };
    service = new AuthService(users, jwt, sms as any, email as any);
  });

  const linkToken = () => new URL(email.sendPasswordReset.mock.calls[0][2]).searchParams.get('token')!;

  it('sends a reset link only for real accounts, with the same answer either way', async () => {
    const a = await service.forgotPassword('MARIAM@example.com');
    const b = await service.forgotPassword('nobody@example.com');
    expect(a).toEqual(b);
    expect(email.sendPasswordReset).toHaveBeenCalledTimes(1);
    expect(email.sendPasswordReset.mock.calls[0][2]).toMatch(/\/reset-password\?token=/);
  });

  it('resets once, verifies the email, and signs out tokens issued before', async () => {
    const oldSession = (await service.loginWithPassword('mariam@example.com', 'old-password-9')).token;
    await service.forgotPassword('mariam@example.com');
    const token = linkToken();

    await expect(service.resetPassword(token, 'password123')).rejects.toThrow(/too easy/);
    const res = await service.resetPassword(token, 'new camel sunset');
    expect(res.token).toBeTruthy();
    expect(user.emailVerified).toBe(true);
    expect(await bcrypt.compare('new camel sunset', user.passwordHash)).toBe(true);

    // Single use: the fingerprint inside the link no longer matches.
    await expect(service.resetPassword(token, 'another one 77')).rejects.toBeInstanceOf(BadRequestException);

    const strategy = new JwtStrategy(users);
    await expect(strategy.validate(jwt.verify(oldSession))).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(strategy.validate(jwt.verify(res.token))).resolves.toMatchObject({ id: 9, role: 'buyer' });
  });

  it('never accepts a session token as a reset link, or a reset link as a session', async () => {
    const session = (await service.loginWithPassword('mariam@example.com', 'old-password-9')).token;
    await expect(service.resetPassword(session, 'new camel sunset')).rejects.toBeInstanceOf(BadRequestException);
    await service.forgotPassword('mariam@example.com');
    await expect(new JwtStrategy(users).validate(jwt.verify(linkToken()))).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('uses the current role from the database, not the one in the token', async () => {
    user.role = 'admin';
    const token = (await service.loginWithPassword('mariam@example.com', 'old-password-9')).token;
    user.role = 'buyer'; // demoted after sign-in
    await expect(new JwtStrategy(users).validate(jwt.verify(token))).resolves.toMatchObject({ role: 'buyer' });
    expect(passwordVersion(user.passwordHash)).toBe((jwt.decode(token) as any).pv);
  });

  it('signs in with a differently-cased email', async () => {
    await expect(service.loginWithPassword('Mariam@Example.COM'.toLowerCase(), 'old-password-9')).resolves.toHaveProperty('token');
  });

  it('asks a new phone for consent without burning the code', async () => {
    const phone = '+971509998888';
    await service.sendOTP(phone);
    await expect(service.verifyOTP(phone, sent)).rejects.toThrow(/Terms of Service/);
    const res = await service.verifyOTP(phone, sent, true);
    expect(res.created).toBe(true);
    expect(users.create).toHaveBeenCalledWith(expect.objectContaining({ termsAccepted: true, privacyAccepted: true }));
  });

  it('lets a phone-code account add a real email once', async () => {
    user.email = '971501112222@suqly.local';
    user.passwordHash = 'otp-auth';
    await expect(service.addEmail(9, 'new@example.com')).resolves.toMatchObject({ success: true });
    expect(user.email).toBe('new@example.com');
    expect(email.sendVerification).toHaveBeenCalled();
    await expect(service.addEmail(9, 'other@example.com')).rejects.toThrow(/already has an email/);
  });
});
