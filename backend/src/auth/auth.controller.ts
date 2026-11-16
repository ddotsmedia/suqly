import { Controller, Post, Body, Headers, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { normalizePhone } from './phone';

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
    body: { name: string; email: string; phone: string; password: string; termsAccepted?: boolean },
  ) {
    const name = (body.name ?? '').trim();
    const email = (body.email ?? '').trim().toLowerCase();
    // Accepts local and international formats, including Arabic-Indic digits.
    const phone = normalizePhone(body.phone);

    if (!name) {
      throw new BadRequestException('Name is required');
    }
    if (name.length > 100) {
      throw new BadRequestException('Name must be 100 characters or fewer');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 100) {
      throw new BadRequestException('A valid email is required');
    }
    if (!phone) {
      throw new BadRequestException(PHONE_HELP);
    }
    if (typeof body.password !== 'string' || body.password.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters');
    }
    if (body.password.length > 128) {
      throw new BadRequestException('Password must be 128 characters or fewer');
    }
    if (body.termsAccepted !== true) {
      throw new BadRequestException('You must accept the terms');
    }

    return this.authService.register({
      name,
      email,
      phone,
      password: body.password,
    });
  }

  @Post('verify-otp')
  @ApiOperation({ summary: 'Verify OTP and get JWT token' })
  @ApiResponse({ status: 200, description: 'Token issued successfully' })
  async verifyOtp(@Body() body: { phone: string; code: string }) {
    const phone = normalizePhone(body?.phone);
    const code = typeof body?.code === 'string' ? body.code.trim() : '';
    if (!phone || !code) {
      throw new BadRequestException('Phone and code are required');
    }

    if (!/^\d{6}$/.test(code)) {
      throw new BadRequestException('Code must be 6 digits');
    }

    return this.authService.verifyOTP(phone, code);
  }

  @Post('login-email')
  @ApiOperation({ summary: 'Sign in with email and password' })
  @ApiResponse({ status: 200, description: 'Token issued successfully' })
  async loginEmail(@Body() body: { email: string; password: string }) {
    const email = (body.email ?? '').trim().toLowerCase();
    if (!email || !body.password) {
      throw new BadRequestException('Email and password are required');
    }

    return this.authService.loginWithPassword(email, body.password);
  }

  @Post('verify-email')
  @ApiOperation({ summary: 'Confirm an email address with the emailed link token' })
  async verifyEmail(@Body() body: { token: string }) {
    if (!body.token || !/^[a-f0-9]{64}$/.test(body.token)) {
      throw new BadRequestException('A valid verification token is required');
    }
    return this.authService.verifyEmail(body.token);
  }

  @Post('resend-verification')
  @ApiOperation({ summary: 'Send a new email verification link' })
  async resendVerification(@Body() body: { email: string }) {
    if (!body.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
      throw new BadRequestException('A valid email is required');
    }
    return this.authService.resendVerification(body.email);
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
  async loginAdmin(@Body() body: { username: string; password: string }) {
    if (!body.username || !body.password) {
      throw new BadRequestException('Username and password are required');
    }

    return this.authService.adminLogin(body.username, body.password);
  }
}
