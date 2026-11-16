import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { User } from './user.entity';
import { Listing } from '../listings/listing.entity';
import { SavedSearch } from '../subscriptions/subscription.entity';
import { PushSubscription } from '../notifications/push-subscription.entity';
import { Notification } from '../notifications/notification.entity';

export const PASSWORD_MIN = 8;
export const DELETED_USERNAME_PREFIX = 'deleted-';

export function isDeletedUser(user: Pick<User, 'username'> | null | undefined): boolean {
  return !user || user.username.startsWith(DELETED_USERNAME_PREFIX);
}

// Self-service account actions for the signed-in user. Uses existing columns only.
@Injectable()
export class AccountService {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    private dataSource: DataSource,
  ) {}

  async hasPassword(userId: number): Promise<boolean> {
    const user = await this.users.findOne({ where: { id: userId }, select: ['id', 'passwordHash'] });
    return Boolean(user?.passwordHash);
  }

  // Sets or changes the email sign-in password. When one exists, the current one is required.
  async changePassword(userId: number, currentPassword: string | undefined, newPassword: string): Promise<void> {
    if (typeof newPassword !== 'string' || newPassword.length < PASSWORD_MIN || newPassword.length > 128) {
      throw new BadRequestException(`Password must be ${PASSWORD_MIN} to 128 characters.`);
    }
    const user = await this.users.findOne({ where: { id: userId }, select: ['id', 'username', 'passwordHash'] });
    if (!user || isDeletedUser(user)) throw new NotFoundException('Account not found');
    if (user.passwordHash) {
      const ok = typeof currentPassword === 'string' && (await bcrypt.compare(currentPassword, user.passwordHash));
      if (!ok) throw new UnauthorizedException('Current password is incorrect.');
    }
    await this.users.update(userId, { passwordHash: await bcrypt.hash(newPassword, 10) });
  }

  // Deletes the account by removing personal data in place. The row stays so messages and
  // reviews keep a valid author, but nothing identifies the person and they cannot sign in.
  async deleteAccount(userId: number, confirm: string): Promise<void> {
    if (confirm !== 'DELETE') throw new BadRequestException('Type DELETE to confirm.');
    const user = await this.users.findOne({ where: { id: userId }, select: ['id', 'username'] });
    if (!user || isDeletedUser(user)) throw new NotFoundException('Account not found');

    const tag = `${userId}-${randomBytes(6).toString('hex')}`;
    await this.dataSource.transaction(async (m) => {
      await m.update(User, userId, {
        username: `${DELETED_USERNAME_PREFIX}${tag}`.slice(0, 50),
        email: `${DELETED_USERNAME_PREFIX}${tag}@deleted.invalid`,
        phone: null,
        passwordHash: await bcrypt.hash(randomBytes(32).toString('hex'), 10),
        displayName: 'Deleted user',
        avatarUrl: null,
        bio: null,
        sellerBio: null,
        emailVerified: false,
        phoneVerified: false,
        emailVerificationTokenHash: null,
        emailVerificationExpiresAt: null,
      } as any);
      // Listings come off the site; rows stay for moderation and message history.
      await m.update(Listing, { userId }, { status: 'expired' });
      await m.delete(SavedSearch, { userId });
      // wishlist_items is not created on every database (its entity was never registered), so
      // only clear it where it exists.
      const [{ t }] = await m.query("SELECT to_regclass('public.wishlist_items') AS t");
      if (t) await m.query('DELETE FROM wishlist_items WHERE "userId" = $1', [userId]);
      await m.delete(PushSubscription, { userId });
      await m.delete(Notification, { userId });
    });
  }
}
