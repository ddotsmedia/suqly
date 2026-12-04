import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { getRepositoryToken } from '@nestjs/typeorm';
import { HttpException, HttpStatus, UnauthorizedException } from '@nestjs/common';
import { AuthService, OTP_DAILY_MAX } from './auth.service';
import { SmsService } from './sms.service';
import { EmailService } from '../notifications/email.service';
import { User } from '../users/user.entity';

// Audit T5: OTP guessing and SMS flooding must be capped per phone, not only per IP.
describe('AuthService OTP limits', () => {
  let service: AuthService;
  let sentCode = '';
  const sms = { sendOtp: jest.fn(async (_p: string, code: string) => { sentCode = code; }) };
  const users = {
    findOne: jest.fn(async () => ({ id: 1, phone: 'x', email: 'e', username: 'user_1', role: 'buyer' })),
    createQueryBuilder: jest.fn(() => {
      const qb: any = { where: () => qb, orWhere: () => qb, orderBy: () => qb, getOne: async () => ({ id: 1, phone: 'x', email: 'e', username: 'user_1', role: 'buyer' }) };
      return qb;
    }),
    exist: jest.fn(async () => false),
    create: jest.fn((d) => d),
    save: jest.fn(async (u) => u),
  };
  let phoneSeq = 0;
  const nextPhone = () => `+97150${String(1000000 + ++phoneSeq)}`;
  const wrong = () => (sentCode === '111111' ? '222222' : '111111');

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: JwtService, useValue: { sign: jest.fn().mockReturnValue('jwt') } },
        { provide: getRepositoryToken(User), useValue: users },
        { provide: SmsService, useValue: sms },
        { provide: EmailService, useValue: { sendVerification: jest.fn() } },
      ],
    }).compile();
    service = moduleRef.get(AuthService);
  });

  it('accepts the correct code once', async () => {
    const phone = nextPhone();
    await service.sendOTP(phone);
    await expect(service.verifyOTP(phone, sentCode)).resolves.toMatchObject({ token: 'jwt' });
    await expect(service.verifyOTP(phone, sentCode)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('discards the code after 5 wrong guesses, even if the right code follows', async () => {
    const phone = nextPhone();
    await service.sendOTP(phone);
    for (let i = 0; i < 4; i++) {
      await expect(service.verifyOTP(phone, wrong())).rejects.toThrow('not right');
    }
    await expect(service.verifyOTP(phone, wrong())).rejects.toThrow('Too many wrong codes');
    await expect(service.verifyOTP(phone, sentCode)).rejects.toThrow('expired');
  });

  it('still accepts the right code after fewer than 5 wrong guesses', async () => {
    const phone = nextPhone();
    await service.sendOTP(phone);
    await expect(service.verifyOTP(phone, wrong())).rejects.toThrow('not right');
    await expect(service.verifyOTP(phone, sentCode)).resolves.toMatchObject({ token: 'jwt' });
  });

  it('rejects codes of a different length without throwing a crypto error', async () => {
    const phone = nextPhone();
    await service.sendOTP(phone);
    await expect(service.verifyOTP(phone, '12')).rejects.toThrow('not right');
  });

  it('allows only one SMS per phone per minute', async () => {
    const phone = nextPhone();
    await service.sendOTP(phone);
    const err = await service.sendOTP(phone).catch((e) => e);
    expect(err).toBeInstanceOf(HttpException);
    expect((err as HttpException).getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
    expect(sms.sendOtp).toHaveBeenCalledTimes(1);
  });

  it('allows a new SMS after the minute has passed', async () => {
    const phone = nextPhone();
    const realNow = Date.now;
    try {
      await service.sendOTP(phone);
      const later = realNow() + 61_000;
      Date.now = () => later;
      await expect(service.sendOTP(phone)).resolves.toMatchObject({ success: true });
      expect(sms.sendOtp).toHaveBeenCalledTimes(2);
    } finally {
      Date.now = realNow;
    }
  });
  it('caps codes per phone per day, then allows them again the next day', async () => {
    const phone = nextPhone();
    const realNow = Date.now;
    let t = Date.UTC(2026, 11, 4, 1, 0, 0);
    try {
      Date.now = () => t;
      for (let i = 0; i < OTP_DAILY_MAX; i++) {
        await service.sendOTP(phone);
        t += 61_000;
      }
      await expect(service.sendOTP(phone)).rejects.toMatchObject({ status: HttpStatus.TOO_MANY_REQUESTS });
      expect(sms.sendOtp).toHaveBeenCalledTimes(OTP_DAILY_MAX);
      t = Date.UTC(2026, 11, 5, 1, 0, 0);
      await expect(service.sendOTP(phone)).resolves.toMatchObject({ success: true });
    } finally {
      Date.now = realNow;
    }
  });
});
