import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Referral } from './community.entities';
import { Listing } from '../listings/listing.entity';
import { User } from '../users/user.entity';
import { isDeletedUser } from '../users/account.service';

// Invite codes are the member id in base 36 behind a fixed prefix: short, shareable, and it is
// fine that they are guessable because a code only ever earns its owner a free bump.
export const codeFor = (userId: number) => `s${(userId * 7 + 1000).toString(36)}`;
export function userIdFor(code: string): number | null {
  const m = /^s([0-9a-z]{2,10})$/i.exec(code.trim());
  if (!m) return null;
  const n = parseInt(m[1].toLowerCase(), 36) - 1000;
  return n > 0 && n % 7 === 0 ? n / 7 : null;
}
export const NEW_ACCOUNT_HOURS = 48;

@Injectable()
export class ReferralsService {
  constructor(
    @InjectRepository(Referral) private referrals: Repository<Referral>,
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Listing) private listings: Repository<Listing>,
  ) {}

  // Called right after sign-up with the code from the invite link; only new accounts count.
  async claim(userId: number, code: unknown) {
    const referrerId = typeof code === 'string' ? userIdFor(code) : null;
    if (!referrerId || referrerId === userId) return { claimed: false };
    const [me, referrer, existing] = await Promise.all([
      this.users.findOne({ where: { id: userId }, select: ['id', 'createdAt', 'username'] }),
      this.users.findOne({ where: { id: referrerId }, select: ['id', 'username'] }),
      this.referrals.findOne({ where: { referredId: userId } }),
    ]);
    if (!me || !referrer || isDeletedUser(referrer) || existing) return { claimed: false };
    if (Date.now() - new Date(me.createdAt).getTime() > NEW_ACCOUNT_HOURS * 3600_000) return { claimed: false };
    await this.referrals.save(this.referrals.create({ referrerId, referredId: userId }));
    return { claimed: true };
  }

  // Credits: one per invited member who has published at least one ad, minus credits used.
  async stats(userId: number) {
    const rows: { invited: string; posted: string; used: string }[] = await this.referrals.query(
      `SELECT count(*) AS invited,
              count(*) FILTER (WHERE EXISTS (SELECT 1 FROM listings l WHERE l."userId" = r."referredId" AND l."publishedAt" IS NOT NULL)) AS posted,
              count(*) FILTER (WHERE r."creditUsedAt" IS NOT NULL) AS used
         FROM referrals r WHERE r."referrerId" = $1`,
      [userId],
    );
    const invited = Number(rows[0]?.invited ?? 0);
    const posted = Number(rows[0]?.posted ?? 0);
    const used = Number(rows[0]?.used ?? 0);
    return { code: codeFor(userId), invited, posted, credits: Math.max(0, posted - used) };
  }

  // An extra bump to the top, outside the weekly free one, paid for with an invite credit.
  async bumpWithCredit(userId: number, listingId: number) {
    const listing = await this.listings.findOne({ where: { id: listingId } });
    if (!listing) throw new NotFoundException('Listing not found');
    if (listing.userId !== userId) throw new ForbiddenException('Only the seller can bump this ad');
    if (listing.status !== 'active') throw new BadRequestException('Only live ads can be bumped');
    if ((await this.stats(userId)).credits < 1) throw new BadRequestException('No invite credits yet. Invite a friend who posts an ad to earn one.');
    const credit: { id: number }[] = await this.referrals.query(
      `SELECT r.id FROM referrals r WHERE r."referrerId" = $1 AND r."creditUsedAt" IS NULL
          AND EXISTS (SELECT 1 FROM listings l WHERE l."userId" = r."referredId" AND l."publishedAt" IS NOT NULL)
        ORDER BY r.id LIMIT 1`,
      [userId],
    );
    if (!credit.length) throw new BadRequestException('No invite credits yet.');
    await this.referrals.update({ id: credit[0].id, creditUsedAt: IsNull() }, { creditUsedAt: new Date() });
    listing.publishedAt = new Date();
    await this.listings.save(listing);
    return { bumped: true, publishedAt: listing.publishedAt };
  }
}
