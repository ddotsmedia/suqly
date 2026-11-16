import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { SmsService } from './sms.service';
import { EmailService } from '../notifications/email.service';
import * as crypto from 'crypto';
import * as bcrypt from 'bcrypt';
import { formatPhone, legacyPhoneDigits } from './phone';

// In-memory OTP state: valid while the API runs as a single instance. Moving it to Redis is Phase 2.
const otpStore = new Map<string, { code: string; expires: number; attempts: number; sentAt: number }>();
const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_RESEND_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

function sameCode(a: string, b: string): boolean {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private jwtService: JwtService,
    private smsService: SmsService,
    private emailService: EmailService,
  ) {}

  private static readonly VERIFY_TTL_MS = 24 * 60 * 60 * 1000;

  private static hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private static verifyLink(token: string): string {
    const base = (process.env.FRONTEND_URL || 'https://suqly.com').replace(/\/$/, '');
    return `${base}/verify-email?token=${token}`;
  }

  // Creates a new one-time token, stores only its hash, and emails the link.
  private async issueVerification(user: User): Promise<void> {
    const token = crypto.randomBytes(32).toString('hex');
    user.emailVerificationTokenHash = AuthService.hashToken(token);
    user.emailVerificationExpiresAt = new Date(Date.now() + AuthService.VERIFY_TTL_MS);
    await this.usersRepository.save(user);
    try {
      await this.emailService.sendVerification(user.email, user.displayName, AuthService.verifyLink(token));
    } catch (error) {
      // Registration must not fail if email is down; the user can request another link.
      console.error('Verification email failed:', error);
    }
  }

  // Finds the account for a normalised phone, including rows saved before phones were normalised.
  private findByPhone(phone: string): Promise<User | null> {
    return this.usersRepository
      .createQueryBuilder('u')
      .where('u.phone = :phone', { phone })
      .orWhere("regexp_replace(u.phone, '[^0-9]', '', 'g') IN (:...digits)", { digits: legacyPhoneDigits(phone) })
      .orderBy('u.id', 'ASC')
      .getOne();
  }

  // user_<digits>, with a short suffix if an older account already holds that name.
  private async uniqueUsername(phone: string): Promise<string> {
    const base = `user_${phone.replace(/\D/g, '')}`.slice(0, 40);
    if (!(await this.usersRepository.exist({ where: { username: base } }))) return base;
    for (let i = 0; i < 5; i++) {
      const candidate = `${base}_${crypto.randomInt(1000, 9999)}`;
      if (!(await this.usersRepository.exist({ where: { username: candidate } }))) return candidate;
    }
    return `${base}_${crypto.randomBytes(4).toString('hex')}`;
  }

  private signFor(user: User): { token: string; user: Partial<User> } {
    const token = this.jwtService.sign({ sub: user.id, email: user.email, phone: user.phone, role: user.role });
    return {
      token,
      user: { id: user.id, email: user.email, phone: user.phone, displayName: user.displayName, role: user.role },
    };
  }

  async sendOTP(phone: string): Promise<{ success: boolean; message: string }> {
    const now = Date.now();
    const existing = otpStore.get(phone);
    // One SMS per phone per minute, whatever IP the requests come from.
    if (existing && now - existing.sentAt < OTP_RESEND_MS && existing.expires > now) {
      throw new HttpException('Please wait a minute before requesting another code', HttpStatus.TOO_MANY_REQUESTS);
    }
    if (otpStore.size > 10000) {
      for (const [k, v] of otpStore) if (v.expires < now) otpStore.delete(k);
    }

    const otp = crypto.randomInt(100000, 999999).toString();

    otpStore.set(phone, { code: otp, expires: now + OTP_TTL_MS, attempts: 0, sentAt: now });

    await this.smsService.sendOtp(phone, otp);

    return { success: true, message: `OTP sent to ${phone}` };
  }

  async verifyOTP(
    phone: string,
    code: string,
  ): Promise<{ token: string; user: Partial<User> }> {
    const otpData = otpStore.get(phone);

    if (!otpData || otpData.expires < Date.now()) {
      throw new UnauthorizedException('OTP expired');
    }

    if (!sameCode(otpData.code, code)) {
      otpData.attempts += 1;
      // Cap guesses per code across all IPs; after that a new code must be requested.
      if (otpData.attempts >= OTP_MAX_ATTEMPTS) {
        otpStore.delete(phone);
        throw new UnauthorizedException('Too many wrong codes. Request a new OTP.');
      }
      throw new UnauthorizedException('Invalid OTP');
    }

    // Delete OTP after successful verification
    otpStore.delete(phone);

    // Find or create user
    let user = await this.findByPhone(phone);

    if (!user) {
      user = this.usersRepository.create({
        phone,
        email: `${phone.replace(/\D/g, '')}@suqly.local`,
        username: await this.uniqueUsername(phone),
        passwordHash: 'otp-auth',
        phoneVerified: true,
        role: 'buyer',
      });
      user = await this.usersRepository.save(user);
    } else {
      user.phoneVerified = true;
      user.phone = phone; // store the normalised form from now on
      user = await this.usersRepository.save(user);
    }

    // Generate JWT token
    const token = this.jwtService.sign({
      sub: user.id,
      email: user.email,
      phone: user.phone,
      role: user.role,
    });

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        displayName: user.displayName,
        role: user.role,
      },
    };
  }

  async register(data: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }): Promise<{ success: boolean; message: string; token: string; user: Partial<User> }> {
    // Say exactly which detail is taken, so the user knows what to change.
    const emailTaken = await this.usersRepository.exist({ where: { email: data.email } });
    const phoneTaken = !!(await this.findByPhone(data.phone));
    if (emailTaken && phoneTaken) {
      throw new ConflictException(
        `An account with the email ${data.email} and the mobile number ${formatPhone(data.phone)} already exists. Sign in instead.`,
      );
    }
    if (emailTaken) {
      throw new ConflictException(`The email ${data.email} is already registered. Sign in, or use a different email.`);
    }
    if (phoneTaken) {
      throw new ConflictException(
        `The mobile number ${formatPhone(data.phone)} is already registered. Sign in with it, or use a different number.`,
      );
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    let user: User;
    try {
      user = await this.usersRepository.save(
        this.usersRepository.create({
          email: data.email,
          phone: data.phone,
          username: await this.uniqueUsername(data.phone),
          passwordHash,
          displayName: data.name,
          role: 'buyer',
          phoneVerified: false,
          emailVerified: false,
          termsAccepted: true,
          privacyAccepted: true,
        }),
      );
    } catch (error) {
      // Two sign-ups racing for the same email: report it like the check above.
      if ((error as { code?: string })?.code === '23505') {
        const detail = String((error as { detail?: string }).detail ?? '');
        throw new ConflictException(
          detail.includes('(email)')
            ? `The email ${data.email} is already registered. Sign in, or use a different email.`
            : `The mobile number ${formatPhone(data.phone)} is already registered. Sign in with it, or use a different number.`,
        );
      }
      throw error;
    }

    await this.issueVerification(user);

    // Signed in straight away; the email link only confirms the address.
    return { success: true, message: 'Account created.', ...this.signFor(user) };
  }

  async verifyEmail(token: string): Promise<{ success: boolean; message: string }> {
    const hash = AuthService.hashToken(token);
    const user = await this.usersRepository.findOne({ where: { emailVerificationTokenHash: hash } });
    if (!user || !user.emailVerificationExpiresAt || user.emailVerificationExpiresAt.getTime() < Date.now()) {
      throw new BadRequestException('This verification link is invalid or has expired. Request a new one.');
    }
    user.emailVerified = true;
    user.emailVerificationTokenHash = null;
    user.emailVerificationExpiresAt = null;
    await this.usersRepository.save(user);
    return { success: true, message: 'Email verified. You can now sign in.' };
  }

  // Always returns the same response so the endpoint does not reveal which emails are registered.
  async resendVerification(email: string): Promise<{ success: boolean; message: string }> {
    const user = await this.usersRepository.findOne({ where: { email: email.trim().toLowerCase() } });
    if (user && !user.emailVerified) {
      await this.issueVerification(user);
    }
    return { success: true, message: 'If that email is registered and not yet verified, a new link has been sent.' };
  }

  // Email + password sign-in for accounts created through register.
  async loginWithPassword(
    email: string,
    password: string,
  ): Promise<{ token: string; user: Partial<User> }> {
    const user = await this.usersRepository.findOne({ where: { email } });
    const valid =
      !!user &&
      user.passwordHash !== 'otp-auth' &&
      (await bcrypt.compare(password, user.passwordHash));
    if (!user || !valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const token = this.jwtService.sign({
      sub: user.id,
      email: user.email,
      phone: user.phone,
      role: user.role,
    });

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        displayName: user.displayName,
        role: user.role,
      },
    };
  }

  async logout(token: string): Promise<{ success: boolean }> {
    // In-memory session cleanup would happen here
    // For S01, we just validate token and return success
    return { success: true };
  }

  async validateToken(token: string): Promise<any> {
    try {
      return this.jwtService.verify(token);
    } catch (err) {
      throw new UnauthorizedException('Invalid token');
    }
  }

  async adminLogin(
    username: string,
    password: string,
  ): Promise<{ token: string; user: Partial<User> }> {
    try {
      console.log('[adminLogin] Attempting login for:', username);

      const user = await this.usersRepository.findOne({
        where: [{ email: username }, { username }],
      });

      console.log('[adminLogin] User found:', user?.email, 'Role:', user?.role);

      if (!user) {
        throw new UnauthorizedException('Invalid credentials');
      }

      if (user.role !== 'admin' && user.role !== 'moderator') {
        console.log('[adminLogin] Access denied - role is:', user.role);
        throw new UnauthorizedException('Access denied - admin only');
      }

      console.log('[adminLogin] Comparing passwords...');
      const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
      console.log('[adminLogin] Password valid:', isPasswordValid);

      if (!isPasswordValid) {
        throw new UnauthorizedException('Invalid credentials');
      }

      const token = this.jwtService.sign({
        sub: user.id,
        email: user.email,
        phone: user.phone,
        role: user.role,
      });

      console.log('[adminLogin] Login successful for:', user.email);

      return {
        token,
        user: {
          id: user.id,
          email: user.email,
          phone: user.phone,
          displayName: user.displayName,
          role: user.role,
        },
      };
    } catch (error) {
      console.error('[adminLogin] Error:', error.message || error);
      throw error;
    }
  }
}
