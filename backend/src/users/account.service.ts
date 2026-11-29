import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { User } from './user.entity';
import { Listing } from '../listings/listing.entity';
import { SavedSearch } from '../subscriptions/subscription.entity';
import { SavedSearch as ListingSavedSearch } from '../listings/saved-search.entity';
import { WishlistItem, WishlistShare } from '../listings/wishlist.entity';
import { PushSubscription } from '../notifications/push-subscription.entity';
import { Notification } from '../notifications/notification.entity';
import { JobApplication, JobCv, JobProfile } from '../applications/job.entities';
import { EmployerProfile } from '../applications/employer.entity';
import { Booking } from '../bookings/booking.entity';

import { hasRealPassword, passwordProblem, PASSWORD_MIN } from '../auth/password-policy';
export { PASSWORD_MIN };
export const DELETED_USERNAME_PREFIX = 'deleted-';

export const SUSPENDED_MESSAGE = 'This account is suspended. Contact Suqly support from the Help page.';
export function isSuspended(user: Pick<User, 'suspendedAt'> | null | undefined): boolean {
  return !!user?.suspendedAt;
}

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
    // Accounts made by phone code store a marker, not a password; they set one without a current one.
    return hasRealPassword(user?.passwordHash);
  }

  // Sets or changes the email sign-in password. When one exists, the current one is required.
  // Returns the updated user so the caller can issue a fresh session: the old tokens, on this and
  // every other device, stop working because the password fingerprint changed.
  async changePassword(userId: number, currentPassword: string | undefined, newPassword: string): Promise<User> {
    const user = await this.users.findOne({ where: { id: userId }, select: ['id', 'username', 'email', 'phone', 'role', 'displayName', 'passwordHash'] });
    if (!user || isDeletedUser(user)) throw new NotFoundException('Account not found');
    const weak = passwordProblem(newPassword, { email: user.email, phone: user.phone, name: user.displayName });
    if (weak) throw new BadRequestException(weak);
    if (hasRealPassword(user.passwordHash)) {
      const ok = typeof currentPassword === 'string' && (await bcrypt.compare(currentPassword, user.passwordHash).catch(() => false));
      if (!ok) throw new UnauthorizedException('Current password is incorrect.');
      if (await bcrypt.compare(newPassword, user.passwordHash).catch(() => false)) {
        throw new BadRequestException('Choose a password different from the current one.');
      }
    }
    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await this.users.update(userId, { passwordHash: user.passwordHash });
    return user;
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
        employerVerified: false,
        emailVerificationTokenHash: null,
        emailVerificationExpiresAt: null,
      } as any);
      // Listings come off the site; rows stay for moderation and message history.
      await m.update(Listing, { userId }, { status: 'expired' });
      await m.delete(SavedSearch, { userId });
      await m.delete(ListingSavedSearch, { userId });
      await m.delete(WishlistItem, { userId });
      await m.delete(WishlistShare, { userId });
      await m.delete(PushSubscription, { userId });
      await m.delete(Notification, { userId });
      // Job seeker data: profile and CVs go; applications they sent are withdrawn without the CV.
      await m.update(JobApplication, { applicantId: userId }, { cvId: null, status: 'withdrawn' });
      await m.delete(JobCv, { userId });
      await m.delete(JobProfile, { userId });
      // Company profile and trade licence copy go too.
      await m.delete(EmployerProfile, { userId });
      // Open bookings the person made are cancelled; providers keep the history.
      await m.update(Booking, { customerId: userId, status: In(['requested', 'accepted']) }, { status: 'cancelled', area: null, note: null });
    });
  }
}
