import { asSellerType } from '../listings/trade-licence';
import { Controller, Get, Post, Body, Headers, BadRequestException, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtGuard } from './jwt.guard';
import { cleanName, PASSWORD_MAX } from './password-policy';
import { AuthService } from './auth.service';
import { normalizePhone } from './phone';
import { googleClientId } from './google';

// Stricter than the old one-@-one-dot check: no spaces, quotes or consecutive dots, a real TLD.
const EMAIL_RE = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;
const cleanEmail = (v: unknown) => {
  const e = typeof v === 'string' ? v.trim().toLowerCase() : '';
  return EMAIL_RE.test(e) && e.length <= 100 && !e.includes('..') ? e : null;
};

const PHONE_HELP = 'Enter a valid mobile number, e.g. 050 123 4567 or +971 50 123 4567';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login')
  @ApiOperation({ summary: 'Send OTP to phone' })
  @ApiResponse({ status: 200, description: 'OTP sent successfully' })
  async login(@Body() body: { phone: string }) {
    const phone = normalizePhone(body?.phone);
    if (!phone) {
      throw new BadRequestException(PHONE_HELP);
    }

    return this.authService.sendOTP(phone);
  }

  @Post('register')
  @ApiOperation({ summary: 'Create an account with email, phone and password' })
  @ApiResponse({ status: 201, description: 'Account created; sign in with phone OTP to verify the phone' })
  @ApiResponse({ status: 409, description: 'Email or phone already registered' })
  async register(
    @Body()
    body: { name: string; email: string; phone: string; password: string; termsAccepted?: boolean; sellerType?: string },
  ) {
    const named = cleanName(body?.name);
    const email = cleanEmail(body?.email);
    // Accepts local and international formats, including Arabic-Indic digits.
    const phone = normalizePhone(body?.phone);

    if ('problem' in named) {
      throw new BadRequestException(named.problem);
    }
    const name = named.name;
    if (!email) {
      throw new BadRequestException('Enter a valid email address, e.g. name@example.com');
    }
    if (!phone) {
      throw new BadRequestException(PHONE_HELP);
    }
    if (typeof body.password !== 'string') {
      throw new BadRequestException('Password is required');
    }
    // Strength (common passwords, own email/phone) is checked in the service.
    if (body.termsAccepted !== true) {
      throw new BadRequestException('You must accept the terms');
    }

    return this.authService.register({
      name,
      email,
      phone,
      password: body.password,
      sellerType: asSellerType(body?.sellerType) ?? 'individual',
    });
  }

  @Post('verify-otp')
  @ApiOperation({ summary: 'Verify OTP and get JWT token' })
  @ApiResponse({ status: 200, description: 'Token issued successfully' })
  async verifyOtp(@Body() body: { phone: string; code: string; termsAccepted?: boolean; sellerType?: string }) {
    const phone = normalizePhone(body?.phone);
    const code = typeof body?.code === 'string' ? body.code.trim() : '';
    if (!phone || !code) {
      throw new BadRequestException('Phone and code are required');
    }

    if (!/^\d{6}$/.test(code)) {
      throw new BadRequestException('Code must be 6 digits');
    }

    return this.authService.verifyOTP(phone, code, body?.termsAccepted === true, asSellerType(body?.sellerType) ?? 'individual');
  }

  @Post('login-email')
  @ApiOperation({ summary: 'Sign in with email and password' })
  @ApiResponse({ status: 200, description: 'Token issued successfully' })
  async loginEmail(@Body() body: { email: string; password: string }) {
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!email || typeof body?.password !== 'string' || !body.password) {
      throw new BadRequestException('Email and password are required');
    }

    return this.authService.loginWithPassword(email, body.password);
  }

  @Get('providers')
  @ApiOperation({ summary: 'Which social sign-in options are switched on (Google client id or null)' })
  providers() {
    return { google: googleClientId() || null };
  }

  @Post('google')
  @ApiOperation({ summary: 'Sign in or sign up with a Google ID token from the "Continue with Google" button' })
  @ApiResponse({ status: 200, description: 'Token issued; created=true for a new account' })
  async google(@Body() body: { credential: string }) {
    const credential = typeof body?.credential === 'string' ? body.credential.trim() : '';
    if (!credential || credential.length > 4096) throw new BadRequestException('Google sign-in did not work. Please try again.');
    return this.authService.signInWithGoogle(credential);
  }

  @Post('verify-email')
  @ApiOperation({ summary: 'Confirm an email address with the emailed link token' })
  async verifyEmail(@Body() body: { token: string }) {
    if (typeof body?.token !== 'string' || !/^[a-f0-9]{64}$/.test(body.token)) {
      throw new BadRequestException('A valid verification token is required');
    }
    return this.authService.verifyEmail(body.token);
  }

  @Post('resend-verification')
  @ApiOperation({ summary: 'Send a new email verification link' })
  async resendVerification(@Body() body: { email: string }) {
    const email = cleanEmail(body?.email);
    if (!email) {
      throw new BadRequestException('A valid email is required');
    }
    return this.authService.resendVerification(email);
  }

  @Post('forgot-password')
  @ApiOperation({ summary: 'Email a one-hour password reset link (same answer whether or not the email exists)' })
  async forgotPassword(@Body() body: { email: string }) {
    const email = cleanEmail(body?.email);
    if (!email) {
      throw new BadRequestException('Enter a valid email address');
    }
    return this.authService.forgotPassword(email);
  }

  @Post('reset-password')
  @ApiOperation({ summary: 'Set a new password with the emailed reset link; signs out other devices' })
  async resetPassword(@Body() body: { token: string; password: string }) {
    if (typeof body?.token !== 'string' || body.token.length > 1000 || typeof body?.password !== 'string' || body.password.length > PASSWORD_MAX) {
      throw new BadRequestException('A reset link and a new password are required');
    }
    return this.authService.resetPassword(body.token, body.password);
  }

  @Post('add-email')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add an email to an account created by phone code' })
  async addEmail(@Body() body: { email: string }, @Request() req: any) {
    const email = cleanEmail(body?.email);
    if (!email) {
      throw new BadRequestException('Enter a valid email address, e.g. name@example.com');
    }
    return this.authService.addEmail(req.user.id, email);
  }

  @Post('logout')
  @ApiOperation({ summary: 'Logout user' })
  async logout(@Headers('authorization') authHeader: string) {
    const token = authHeader?.replace('Bearer ', '');
    if (!token) {
      throw new BadRequestException('Token required');
    }

    return this.authService.logout(token);
  }

  @Post('login-admin')
  @ApiOperation({ summary: 'Admin login with username and password' })
  @ApiResponse({ status: 200, description: 'Admin token issued successfully' })
  async loginAdmin(@Body() body: { username: string; password: string; code?: string }) {
    if (typeof body?.username !== 'string' || typeof body?.password !== 'string' || !body.username || !body.password) {
      throw new BadRequestException('Username and password are required');
    }

    const code = typeof body.code === 'string' ? body.code.slice(0, 32) : undefined;
    return this.authService.adminLogin(body.username, body.password, code);
  }

  // ---- Two-step sign-in (staff only; see AuthService) ----

  @Get('mfa')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Whether two-step sign-in is on for this staff account' })
  async mfaStatus(@Request() req: any) {
    return { success: true, data: { ...(await this.authService.mfaStatus(Number(req.user.id))), sessionVerified: !!req.user.mfa } };
  }

  @Post('mfa/setup')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Start two-step sign-in: returns a secret and an otpauth:// link for the authenticator app' })
  async mfaSetup(@Request() req: any) {
    return { success: true, data: await this.authService.mfaSetup(Number(req.user.id)) };
  }

  @Post('mfa/enable')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Confirm with a code from the app; returns one-time recovery codes and a new session token' })
  async mfaEnable(@Body() body: { code?: string }, @Request() req: any) {
    return { success: true, data: await this.authService.mfaEnable(Number(req.user.id), String(body?.code ?? '')) };
  }

  @Post('mfa/disable')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Turn two-step sign-in off (needs a current code)' })
  async mfaDisable(@Body() body: { code?: string }, @Request() req: any) {
    return { success: true, data: await this.authService.mfaDisable(Number(req.user.id), String(body?.code ?? ''), !!req.user.mfa) };
  }

  @Post('mfa/recovery-codes')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Replace the recovery codes (needs a current code)' })
  async mfaRecoveryCodes(@Body() body: { code?: string }, @Request() req: any) {
    return { success: true, data: await this.authService.mfaNewRecoveryCodes(Number(req.user.id), String(body?.code ?? ''), !!req.user.mfa) };
  }
}
