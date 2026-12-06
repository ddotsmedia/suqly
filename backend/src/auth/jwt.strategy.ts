import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { isDeletedUser, isSuspended, SUSPENDED_MESSAGE } from '../users/account.service';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { JWT_SECRET, passwordVersion } from './session';
import { isStaff } from '../common/guards/staff.guard';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(@InjectRepository(User) private users: Repository<User>) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: JWT_SECRET(),
    });
  }

  async validate(payload: any) {
    // Reset links are signed with the same key but are not sessions.
    if (payload?.purpose) throw new UnauthorizedException();
    // Tokens stay valid for days, so a deleted account must be refused here, not only at sign-in.
    const user = await this.users.findOne({ where: { id: payload.sub }, select: ['id', 'username', 'role', 'passwordHash', 'suspendedAt', 'mfaEnabled'] });
    if (isDeletedUser(user)) throw new UnauthorizedException();
    if (isSuspended(user)) throw new UnauthorizedException(SUSPENDED_MESSAGE);
    // Password changed or reset since this token was issued: sign this device out.
    // (Tokens issued before fingerprints existed carry no pv and stay valid until they expire.)
    if (payload.pv && payload.pv !== passwordVersion(user!.passwordHash)) throw new UnauthorizedException();
    // The current role, so a removed admin or moderator loses access at once, not in 7 days.
    let role = user!.role ?? payload.role;
    // Staff with two-step sign-in turned on get staff rights only from a session that passed it
    // (admin sign-in with a code). Any other session of theirs is an ordinary user session.
    if (user!.mfaEnabled && !payload.mfa && isStaff({ role })) role = 'buyer';
    return {
      id: payload.sub,
      email: payload.email,
      phone: payload.phone,
      role,
      mfa: !!payload.mfa,
    };
  }
}
