import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { isDeletedUser } from '../users/account.service';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(@InjectRepository(User) private users: Repository<User>) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'suqly-super-secret-key-dev-only',
    });
  }

  async validate(payload: any) {
    // Tokens stay valid for days, so a deleted account must be refused here, not only at sign-in.
    const user = await this.users.findOne({ where: { id: payload.sub }, select: ['id', 'username'] });
    if (isDeletedUser(user)) throw new UnauthorizedException();
    return {
      id: payload.sub,
      email: payload.email,
      phone: payload.phone,
      role: payload.role,
    };
  }
}
