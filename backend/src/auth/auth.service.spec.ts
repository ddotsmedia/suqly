import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AuthService } from './auth.service';
import { SmsService } from './sms.service';
import { EmailService } from '../notifications/email.service';
import { User } from '../users/user.entity';
import { ConflictException } from '@nestjs/common';

let phoneOwner: any = null;
let emailOwner: any = null;

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn().mockReturnValue('test-token'),
            verify: jest.fn().mockReturnValue({ sub: 1 }),
          },
        },
        {
          provide: getRepositoryToken(User),
          useValue: {
            findOne: jest.fn(),
            exist: jest.fn(async () => false),
            createQueryBuilder: jest.fn(() => {
              let byEmail = false;
              const qb: any = { where: (sql: string) => ((byEmail = sql.includes('email')), qb), orWhere: () => qb, orderBy: () => qb, getOne: async () => (byEmail ? emailOwner : phoneOwner) };
              return qb;
            }),
            create: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: SmsService,
          useValue: {
            sendOtp: jest.fn(),
            sendMessage: jest.fn(),
          },
        },
        {
          provide: EmailService,
          useValue: {
            sendVerification: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should send OTP successfully', async () => {
    const result = await service.sendOTP('+971501234567');
    expect(result).toEqual({
      success: true,
      message: expect.any(String),
    });
  });

  it('should handle invalid phone format', async () => {
    const result = await service.sendOTP('invalid-phone');
    expect(result).toEqual({
      success: true,
      message: expect.any(String),
    });
  });

  describe('register', () => {
    const input = { name: 'Test User', email: 'test@example.com', phone: '+971509379212', password: 'secret-pass' };

    afterEach(() => {
      phoneOwner = null;
      emailOwner = null;
    });

    it('rejects an email that is already registered', async () => {
      const repo = (service as any).usersRepository;
      emailOwner = { id: 3, email: 'Test@Example.com' }; // older row saved with capitals
      await expect(service.register(input)).rejects.toThrow('The email test@example.com is already registered');
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('rejects a phone already registered, whatever format the old row used', async () => {
      const repo = (service as any).usersRepository;
      phoneOwner = { id: 5, phone: '050 937 9212' };
      await expect(service.register(input)).rejects.toThrow('The mobile number +971 50 937 9212 is already registered');
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('names both when the email and the number are both taken', async () => {
      const repo = (service as any).usersRepository;
      emailOwner = { id: 3 };
      phoneOwner = { id: 5 };
      await expect(service.register(input)).rejects.toThrow(/test@example\.com and the mobile number \+971 50 937 9212/);
    });

    it('turns a unique-key race into 409, not 500', async () => {
      const repo = (service as any).usersRepository;
      repo.create.mockImplementation((d: any) => d);
      repo.save.mockRejectedValueOnce(Object.assign(new Error('duplicate key'), { code: '23505' }));
      await expect(service.register(input)).rejects.toBeInstanceOf(ConflictException);
    });

    it('gives the new account a free username when user_<digits> is taken', async () => {
      const repo = (service as any).usersRepository;
      repo.exist.mockImplementation(async ({ where }: any) => where.username === 'user_971509379212');
      repo.create.mockImplementation((d: any) => d);
      repo.save.mockImplementation(async (d: any) => ({ id: 9, ...d }));
      await service.register(input);
      expect(repo.save.mock.calls.at(-1)[0].username).toMatch(/^user_971509379212_\d{4}$/);
    });

    it('stores a bcrypt hash, never the plain password', async () => {
      const repo = (service as any).usersRepository;
      repo.findOne.mockResolvedValue(null);
      repo.create.mockImplementation((d: any) => d);
      repo.save.mockImplementation(async (d: any) => ({ id: 9, ...d }));
      const result = await service.register(input);
      const saved = repo.save.mock.calls[0][0];
      expect(saved.passwordHash).not.toBe(input.password);
      expect(saved.passwordHash).toMatch(/^\$2[aby]\$/);
      expect(saved.phoneVerified).toBe(false);
      expect(result.user).toEqual({ id: 9, email: input.email, phone: input.phone, displayName: input.name, role: 'buyer' });
      expect(result.token).toBe('test-token');
      expect(JSON.stringify(result)).not.toContain('passwordHash');
    });
  });
});
