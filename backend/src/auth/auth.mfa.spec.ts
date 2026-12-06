import { JwtService } from '@nestjs/jwt';
import { BadRequestException, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';
import { currentStep, totpAt } from './totp';

// Two-step sign-in for staff: setup, confirm, sign-in with a code, replay, recovery codes,
// and staff rights only on sessions that passed the code step.
describe('AuthService two-step sign-in', () => {
  const jwt = new JwtService({ secret: 'mfa-test-secret-0123456789abcdef', signOptions: { expiresIn: '7d' } });
  let admin: any;
  let users: any;
  let service: AuthService;

  beforeEach(async () => {
    process.env.JWT_SECRET = 'mfa-test-secret-0123456789abcdef';
    admin = {
      id: 4, username: 'admin', email: 'admin@suqly.com', phone: null, role: 'admin', displayName: 'Admin',
      passwordHash: await bcrypt.hash('Admin-pass-123', 4), mfaEnabled: false, mfaSecret: null, mfaRecovery: null, mfaLastStep: null,
    };
    users = {
      findOne: jest.fn(async ({ where }: any) => (where?.id === admin.id || where?.username === admin.username ? admin : null)),
      createQueryBuilder: jest.fn(() => {
        let set: any = {};
        let params: any = {};
        const qb: any = {
          where: (_s: string, p: any) => ((params = { ...params, ...p }), qb),
          orWhere: () => qb,
          andWhere: (_s: string, p: any) => ((params = { ...params, ...p }), qb),
          orderBy: () => qb,
          getOne: async () => (params.email === admin.email ? admin : null),
          update: () => qb,
          set: (v: any) => ((set = v), qb),
          execute: async () => {
            if (admin.mfaLastStep !== null && admin.mfaLastStep >= params.step) return { affected: 0 };
            Object.assign(admin, set);
            return { affected: 1 };
          },
        };
        return qb;
      }),
      update: jest.fn(async (_w: any, v: any) => Object.assign(admin, v)),
      exist: jest.fn(async () => false),
    };
    service = new AuthService(users, jwt, { sendOtp: jest.fn() } as any, {} as any);
  });

  const codeNow = (secret: string, offset = 0) => totpAt(secret, currentStep() + offset);

  async function turnOn() {
    const { secret, otpauthUrl } = await service.mfaSetup(4);
    expect(otpauthUrl).toContain(`secret=${secret}`);
    expect(admin.mfaSecret).not.toContain(secret); // stored encrypted
    expect(admin.mfaEnabled).toBe(false); // nothing changes until confirmed
    const res = await service.mfaEnable(4, codeNow(secret));
    return { secret, ...res };
  }

  it('signs in without a code while two-step sign-in is off', async () => {
    const res = await service.adminLogin('admin@suqly.com', 'Admin-pass-123');
    expect((jwt.decode(res.token) as any).mfa).toBeUndefined();
  });

  it('turns on only after a valid code, then returns 10 recovery codes and a verified session', async () => {
    const { secret } = await service.mfaSetup(4);
    await expect(service.mfaEnable(4, '000000')).rejects.toBeInstanceOf(BadRequestException);
    expect(admin.mfaEnabled).toBe(false);
    const res = await service.mfaEnable(4, codeNow(secret));
    expect(admin.mfaEnabled).toBe(true);
    expect(res.recoveryCodes).toHaveLength(10);
    expect(admin.mfaRecovery).toHaveLength(10);
    expect(admin.mfaRecovery).not.toContain(res.recoveryCodes[0]); // stored hashed
    expect((jwt.decode(res.token) as any).mfa).toBe(true);
    await expect(service.mfaSetup(4)).rejects.toBeInstanceOf(BadRequestException); // cannot be replaced silently
  });

  it('asks for the code only after the right password, and refuses wrong or reused codes', async () => {
    const { secret } = await turnOn();
    await expect(service.adminLogin('admin@suqly.com', 'wrong-password')).rejects.toMatchObject({ response: { message: 'Invalid admin email or password' } });
    await expect(service.adminLogin('admin@suqly.com', 'Admin-pass-123')).rejects.toMatchObject({ response: { mfaRequired: true } });
    await expect(service.adminLogin('admin@suqly.com', 'Admin-pass-123', '123456')).rejects.toBeInstanceOf(UnauthorizedException);
    // The code used to confirm setup cannot be used again; the next one works once.
    await expect(service.adminLogin('admin@suqly.com', 'Admin-pass-123', codeNow(secret))).rejects.toBeInstanceOf(UnauthorizedException);
    const ok = await service.adminLogin('admin@suqly.com', 'Admin-pass-123', codeNow(secret, 1));
    expect((jwt.decode(ok.token) as any).mfa).toBe(true);
    await expect(service.adminLogin('admin@suqly.com', 'Admin-pass-123', codeNow(secret, 1))).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('accepts each recovery code once', async () => {
    const { recoveryCodes } = await turnOn();
    const ok = await service.adminLogin('admin@suqly.com', 'Admin-pass-123', recoveryCodes[3].toUpperCase());
    expect((jwt.decode(ok.token) as any).mfa).toBe(true);
    expect(admin.mfaRecovery).toHaveLength(9);
    await expect(service.adminLogin('admin@suqly.com', 'Admin-pass-123', recoveryCodes[3])).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('gives staff rights only to sessions that passed the code step', async () => {
    const { token } = await turnOn();
    const strategy = new JwtStrategy(users);
    const plain = jwt.sign({ sub: 4, email: admin.email, role: 'admin' }); // e.g. a normal suqly.com sign-in
    await expect(strategy.validate(jwt.verify(plain))).resolves.toMatchObject({ role: 'buyer', mfa: false });
    await expect(strategy.validate(jwt.verify(token))).resolves.toMatchObject({ role: 'admin', mfa: true });
  });

  it('turns off only from a verified session with a valid code', async () => {
    const { secret } = await turnOn();
    await expect(service.mfaDisable(4, codeNow(secret, 1), false)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.mfaDisable(4, '000000', true)).rejects.toBeInstanceOf(BadRequestException);
    await service.mfaDisable(4, codeNow(secret, 1), true);
    expect(admin).toMatchObject({ mfaEnabled: false, mfaSecret: null, mfaRecovery: null });
  });

  it('is only for staff accounts', async () => {
    admin.role = 'buyer';
    await expect(service.mfaSetup(4)).rejects.toBeInstanceOf(ForbiddenException);
  });
});
