import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
  ForbiddenException,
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
import { hasRealPassword, isPlaceholderEmail, passwordProblem, PLACEHOLDER_EMAIL_DOMAIN, NO_PASSWORD_HASH } from './password-policy';
import { passwordVersion, RESET_PURPOSE, RESET_TTL, sessionPayload } from './session';
import { isDeletedUser, isSuspended, SUSPENDED_MESSAGE } from '../users/account.service';
import { isStaff } from '../common/guards/staff.guard';
import { googleClientId, verifyGoogleIdToken } from './google';
import { hashRecoveryCode, matchTotp, newRecoveryCodes, newTotpSecret, openSecret, otpauthUrl, sealSecret } from './totp';

// In-memory OTP state: valid while the API runs as a single instance. Moving it to Redis is Phase 2.
const otpStore = new Map<string, { code: string; expires: number; attempts: number; sentAt: number }>();
const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_RESEND_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
// Each code is a paid SMS: cap codes per phone per UTC day, whatever IPs the requests come from.
export const OTP_DAILY_MAX = 8;
const otpDaily = new Map<string, { day: string; count: number }>();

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

  // Emails are stored lower-case since #143, but older rows may not be; match either.
  private findByEmail(email: string): Promise<User | null> {
    return this.usersRepository
      .createQueryBuilder('u')
      .where('LOWER(u.email) = :email', { email: email.trim().toLowerCase() })
      .orderBy('u.id', 'ASC')
      .getOne();
  }

  private static frontendBase(): string {
    return (process.env.FRONTEND_URL || 'https://suqly.com').replace(/\/$/, '');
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

  // user_<digits> (or another base), with a short suffix if an older account already holds that name.
  private async uniqueUsername(phone: string, base = `user_${phone.replace(/\D/g, '')}`.slice(0, 40)): Promise<string> {
    if (!(await this.usersRepository.exist({ where: { username: base } }))) return base;
    for (let i = 0; i < 5; i++) {
      const candidate = `${base}_${crypto.randomInt(1000, 9999)}`;
      if (!(await this.usersRepository.exist({ where: { username: candidate } }))) return candidate;
    }
    return `${base}_${crypto.randomBytes(4).toString('hex')}`;
  }

  // Every way of signing in ends here, so a suspended account is refused in one place.
  private signFor(user: User, opts: { mfa?: boolean } = {}): { token: string; user: Partial<User> } {
    if (isSuspended(user)) throw new ForbiddenException(SUSPENDED_MESSAGE);
    const token = this.jwtService.sign(sessionPayload(user, opts));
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
    const day = new Date(now).toISOString().slice(0, 10);
    const sent = otpDaily.get(phone);
    const today = sent?.day === day ? sent.count : 0;
    if (today >= OTP_DAILY_MAX) {
      throw new HttpException('Too many codes requested for this number today. Try again tomorrow or sign in with email.', HttpStatus.TOO_MANY_REQUESTS);
    }
    if (otpStore.size > 10000) {
      for (const [k, v] of otpStore) if (v.expires < now) otpStore.delete(k);
    }
    if (otpDaily.size > 10000) {
      for (const [k, v] of otpDaily) if (v.day !== day) otpDaily.delete(k);
    }
    otpDaily.set(phone, { day, count: today + 1 });

    const otp = crypto.randomInt(100000, 999999).toString();

    otpStore.set(phone, { code: otp, expires: now + OTP_TTL_MS, attempts: 0, sentAt: now });

    await this.smsService.sendOtp(phone, otp);

    return { success: true, message: 'Code sent' };
  }

  async verifyOTP(
    phone: string,
    code: string,
    termsAccepted = false,
    sellerType: 'individual' | 'business' | 'employer' = 'individual',
  ): Promise<{ token: string; user: Partial<User>; created?: boolean }> {
    const otpData = otpStore.get(phone);

    if (!otpData || otpData.expires < Date.now()) {
      throw new UnauthorizedException('This code has expired. Request a new one.');
    }

    if (!sameCode(otpData.code, code)) {
      otpData.attempts += 1;
      // Cap guesses per code across all IPs; after that a new code must be requested.
      if (otpData.attempts >= OTP_MAX_ATTEMPTS) {
        otpStore.delete(phone);
        throw new UnauthorizedException('Too many wrong codes. Request a new one.');
      }
      throw new UnauthorizedException('That code is not right. Check the SMS and try again.');
    }

    let user = await this.findByPhone(phone);
    // A first sign-in by code creates the account, so it needs the same consent as Register.
    // The code is kept so the person can tick the box and continue without a new SMS.
    if (!user && !termsAccepted) {
      throw new BadRequestException('Please accept the Terms of Service and Privacy Policy to create your account.');
    }
    if (user && isDeletedUser(user)) {
      otpStore.delete(phone);
      throw new UnauthorizedException('This account was deleted.');
    }

    otpStore.delete(phone);

    let created = false;
    if (!user) {
      user = await this.usersRepository.save(
        this.usersRepository.create({
          phone,
          email: `${phone.replace(/\D/g, '')}${PLACEHOLDER_EMAIL_DOMAIN}`,
          username: await this.uniqueUsername(phone),
          passwordHash: NO_PASSWORD_HASH,
          phoneVerified: true,
          role: 'buyer',
          sellerType,
          termsAccepted: true,
          privacyAccepted: true,
        }),
      );
      created = true;
    } else {
      user.phoneVerified = true;
      user.phone = phone; // store the normalised form from now on
      user = await this.usersRepository.save(user);
    }

    return { ...this.signFor(user), created };
  }

  async register(data: {
    name: string;
    email: string;
    phone: string;
    password: string;
    sellerType?: 'individual' | 'business' | 'employer';
  }): Promise<{ success: boolean; message: string; token: string; user: Partial<User> }> {
    // Say exactly which detail is taken, so the user knows what to change.
    const weak = passwordProblem(data.password, { email: data.email, phone: data.phone, name: data.name });
    if (weak) throw new BadRequestException(weak);
    const emailTaken = !!(await this.findByEmail(data.email));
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
          sellerType: data.sellerType ?? 'individual',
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
    const user = await this.findByEmail(email);
    if (user && !user.emailVerified && !isPlaceholderEmail(user.email) && !isDeletedUser(user)) {
      await this.issueVerification(user);
    }
    return { success: true, message: 'If that email is registered and not yet verified, a new link has been sent.' };
  }

  // Email + password sign-in for accounts created through register.
  async loginWithPassword(
    email: string,
    password: string,
  ): Promise<{ token: string; user: Partial<User> }> {
    const user = await this.findByEmail(email);
    const valid =
      !!user &&
      !isDeletedUser(user) &&
      hasRealPassword(user.passwordHash) &&
      (await bcrypt.compare(password, user.passwordHash).catch(() => false)); // malformed hash = no login, not 500
    if (!user || !valid) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.signFor(user);
  }

  // "Continue with Google". Google has verified the email, so a matching Suqly account is signed in
  // and linked; otherwise a new account is created. An existing account whose email was never
  // verified is not linked: whoever registered it may not own the inbox (pre-account takeover).
  async signInWithGoogle(credential: string): Promise<{ token: string; user: Partial<User>; created?: boolean }> {
    const clientId = googleClientId();
    if (!clientId) throw new BadRequestException('Google sign-in is not available.');
    const profile = await verifyGoogleIdToken(credential, { clientId });
    if (!profile) throw new UnauthorizedException('Google sign-in did not work. Please try again.');

    let user = await this.usersRepository.findOne({ where: { googleSub: profile.sub } });
    if (!user) {
      const byEmail = await this.findByEmail(profile.email);
      if (byEmail && !isDeletedUser(byEmail)) {
        if (byEmail.googleSub) throw new UnauthorizedException('This email is linked to a different Google account.');
        if (!byEmail.emailVerified) {
          throw new ConflictException(
            `An account with ${profile.email} already exists but its email is not verified yet. Sign in with your password, or use "Forgot password" to verify it, then you can continue with Google.`,
          );
        }
        byEmail.googleSub = profile.sub;
        if (!byEmail.displayName && profile.name) byEmail.displayName = profile.name;
        user = await this.usersRepository.save(byEmail);
      } else if (byEmail) {
        user = byEmail; // deleted: refused below
      }
    }
    if (user && isDeletedUser(user)) throw new UnauthorizedException('This account was deleted.');
    if (user) return this.signFor(user);

    const local = profile.email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 30) || 'member';
    try {
      user = await this.usersRepository.save(
        this.usersRepository.create({
          email: profile.email,
          username: await this.uniqueUsername('', `user_${local}`),
          passwordHash: NO_PASSWORD_HASH,
          displayName: profile.name || null,
          googleSub: profile.sub,
          emailVerified: true,
          phoneVerified: false,
          role: 'buyer',
          // The button says "By continuing you agree to the Terms and Privacy Policy".
          termsAccepted: true,
          privacyAccepted: true,
        } as Partial<User>),
      );
    } catch (error) {
      // Two taps racing: the first one created the account, so sign in to it.
      if ((error as { code?: string })?.code !== '23505') throw error;
      user = await this.usersRepository.findOne({ where: { googleSub: profile.sub } });
      if (!user) throw new ConflictException('Please try again.');
      return this.signFor(user);
    }
    return { ...this.signFor(user), created: true };
  }

  // Always the same answer, so the form does not reveal which emails have accounts.
  async forgotPassword(email: string): Promise<{ success: boolean; message: string }> {
    const message = 'If an account uses that email, we have sent a link to reset the password. It works for 1 hour.';
    const user = await this.findByEmail(email);
    if (!user || isDeletedUser(user) || isPlaceholderEmail(user.email)) return { success: true, message };
    const token = this.jwtService.sign(
      { sub: user.id, purpose: RESET_PURPOSE, pv: passwordVersion(user.passwordHash) },
      { expiresIn: RESET_TTL },
    );
    try {
      await this.emailService.sendPasswordReset(user.email, user.displayName, `${AuthService.frontendBase()}/reset-password?token=${token}`);
    } catch (error) {
      console.error('Password reset email failed:', error);
    }
    return { success: true, message };
  }

  // Sets a new password from an emailed link. The link is single use: once the password changes,
  // its fingerprint no longer matches. Opening it also proves the inbox, so the email is verified.
  async resetPassword(token: string, password: string): Promise<{ success: boolean; message: string; token: string; user: Partial<User> }> {
    const invalid = new BadRequestException('This reset link is invalid or has expired. Request a new one.');
    let payload: { sub?: number; purpose?: string; pv?: string };
    try {
      payload = this.jwtService.verify(token);
    } catch {
      throw invalid;
    }
    if (payload.purpose !== RESET_PURPOSE || !payload.sub) throw invalid;
    const user = await this.usersRepository.findOne({ where: { id: payload.sub } });
    if (!user || isDeletedUser(user) || passwordVersion(user.passwordHash) !== payload.pv) throw invalid;
    const weak = passwordProblem(password, { email: user.email, phone: user.phone, name: user.displayName });
    if (weak) throw new BadRequestException(weak);
    user.passwordHash = await bcrypt.hash(password, 10);
    user.emailVerified = true;
    user.emailVerificationTokenHash = null;
    user.emailVerificationExpiresAt = null;
    await this.usersRepository.save(user);
    return { success: true, message: 'Password changed. You are signed in, and signed out on other devices.', ...this.signFor(user) };
  }

  // Accounts made by phone code have no real email. This lets them add one (then verify it),
  // so they can also sign in with a password and recover the account by email.
  async addEmail(userId: number, email: string): Promise<{ success: boolean; message: string }> {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user || isDeletedUser(user)) throw new UnauthorizedException();
    if (!isPlaceholderEmail(user.email)) {
      throw new BadRequestException('Your account already has an email. To change it, contact support from the Help page.');
    }
    const existing = await this.findByEmail(email);
    if (existing && existing.id !== user.id) {
      throw new ConflictException('That email is already used by another account.');
    }
    user.email = email;
    user.emailVerified = false;
    try {
      await this.issueVerification(user);
    } catch (error) {
      if ((error as { code?: string })?.code === '23505') throw new ConflictException('That email is already used by another account.');
      throw error;
    }
    return { success: true, message: `Email added. We sent a link to ${email} to confirm it.` };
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
    code?: string,
  ): Promise<{ token: string; user: Partial<User> }> {
    const login = username.trim();
    const user = (await this.findByEmail(login)) ?? (await this.usersRepository.findOne({ where: { username: login } }));
    // Same message for every failure so the form does not reveal which accounts exist or are staff.
    const valid =
      !!user &&
      ['admin', 'moderator', 'staff'].includes(user.role) &&
      !isDeletedUser(user) &&
      hasRealPassword(user.passwordHash) &&
      (await bcrypt.compare(password, user.passwordHash).catch(() => false));
    if (!user || !valid) {
      throw new UnauthorizedException('Invalid admin email or password');
    }
    if (user.mfaEnabled) {
      // Asked only after the password is right, so the code step reveals nothing to a guesser.
      if (!code?.trim()) {
        throw new UnauthorizedException({ statusCode: 401, mfaRequired: true, message: 'Enter the 6-digit code from your authenticator app.' });
      }
      if (!(await this.checkSecondFactor(user, code))) {
        throw new UnauthorizedException({ statusCode: 401, mfaRequired: true, message: 'That code is not valid. Try the next one, or use a recovery code.' });
      }
      return this.signFor(user, { mfa: true });
    }
    return this.signFor(user);
  }

  // ---- Two-step sign-in for staff (authenticator app codes, auth/totp.ts) ----

  /** True when `code` is a current authenticator code or an unused recovery code (which is then used up). */
  private async checkSecondFactor(user: User, code: string): Promise<boolean> {
    const secret = openSecret(user.mfaSecret);
    const step = secret ? matchTotp(secret, code, user.mfaLastStep ?? null) : null;
    if (step !== null) {
      // Conditional update: two requests racing with the same code cannot both win.
      const res = await this.usersRepository
        .createQueryBuilder()
        .update(User)
        .set({ mfaLastStep: step })
        .where('id = :id', { id: user.id })
        .andWhere('(mfa_last_step IS NULL OR mfa_last_step < :step)', { step })
        .execute();
      return (res.affected ?? 0) > 0;
    }
    const hash = hashRecoveryCode(code);
    const left = user.mfaRecovery ?? [];
    if (!/[a-z0-9]{12}/i.test(String(code).replace(/[^a-z0-9]/gi, '')) || !left.includes(hash)) return false;
    await this.usersRepository.update({ id: user.id }, { mfaRecovery: left.filter((h) => h !== hash) });
    return true;
  }

  private async staffAccount(userId: number): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    // The stored role, not the session's: an un-verified staff session is downgraded to a buyer.
    if (!user || isDeletedUser(user) || !isStaff(user)) throw new ForbiddenException('Two-step sign-in is for admin and moderator accounts.');
    return user;
  }

  async mfaStatus(userId: number) {
    const user = await this.staffAccount(userId);
    return { enabled: !!user.mfaEnabled, recoveryCodesLeft: user.mfaEnabled ? (user.mfaRecovery ?? []).length : 0 };
  }

  /** Step 1: a new secret for the authenticator app. Nothing changes for sign-in until it is confirmed. */
  async mfaSetup(userId: number) {
    const user = await this.staffAccount(userId);
    if (user.mfaEnabled) throw new BadRequestException('Two-step sign-in is already on. Turn it off first to move it to a new phone.');
    const secret = newTotpSecret();
    await this.usersRepository.update({ id: user.id }, { mfaSecret: sealSecret(secret), mfaLastStep: null, mfaRecovery: null });
    return { secret, otpauthUrl: otpauthUrl(user.email || user.username || `user-${user.id}`, secret) };
  }

  /** Step 2: confirm with a code from the app. Returns recovery codes (shown once) and a verified session. */
  async mfaEnable(userId: number, code: string) {
    const user = await this.staffAccount(userId);
    if (user.mfaEnabled) throw new BadRequestException('Two-step sign-in is already on.');
    const secret = openSecret(user.mfaSecret);
    if (!secret) throw new BadRequestException('Start the setup again.');
    const step = matchTotp(secret, code);
    if (step === null) throw new BadRequestException('That code is not valid. Check the time on your phone and try the newest code.');
    const recoveryCodes = newRecoveryCodes();
    await this.usersRepository.update(
      { id: user.id },
      { mfaEnabled: true, mfaLastStep: step, mfaRecovery: recoveryCodes.map(hashRecoveryCode) },
    );
    return { recoveryCodes, ...this.signFor(user, { mfa: true }) };
  }

  /** Turning it off needs a current code (or a recovery code) from a verified session. */
  async mfaDisable(userId: number, code: string, sessionVerified: boolean) {
    const user = await this.staffAccount(userId);
    if (!user.mfaEnabled) throw new BadRequestException('Two-step sign-in is already off.');
    if (!sessionVerified) throw new ForbiddenException('Sign in to the admin panel with your code first.');
    if (!(await this.checkSecondFactor(user, code))) throw new BadRequestException('That code is not valid.');
    await this.usersRepository.update({ id: user.id }, { mfaEnabled: false, mfaSecret: null, mfaRecovery: null, mfaLastStep: null });
    return this.signFor(user);
  }

  /** New recovery codes replace the old ones. Needs a current code. */
  async mfaNewRecoveryCodes(userId: number, code: string, sessionVerified: boolean) {
    const user = await this.staffAccount(userId);
    if (!user.mfaEnabled || !sessionVerified) throw new ForbiddenException('Sign in to the admin panel with your code first.');
    if (!(await this.checkSecondFactor(user, code))) throw new BadRequestException('That code is not valid.');
    const recoveryCodes = newRecoveryCodes();
    await this.usersRepository.update({ id: user.id }, { mfaRecovery: recoveryCodes.map(hashRecoveryCode) });
    return { recoveryCodes };
  }
}
