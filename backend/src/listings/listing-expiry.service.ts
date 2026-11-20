import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Listing } from './listing.entity';
import { Notification } from '../notifications/notification.entity';

const DAY = 24 * 3600_000;
export const AD_LIFETIME_DAYS = 90;
export const REMIND_DAYS = 3;
export const RENEW_WINDOW_DAYS = 14;
export const EXPIRY_TOPIC = 'ad_expiring';
export const EXPIRED_TOPIC = 'ad_expired';

// Ads run for 90 days. Three days before the end the seller is told and can renew for free with
// one tap; ads not renewed are taken off the site (status 'expired') and can be republished.
// Every ad gets a reminder before it expires, including old ads from before this existed.
@Injectable()
export class ListingExpiryService {
  private readonly logger = new Logger('ListingExpiry');

  constructor(
    @InjectRepository(Listing) private listings: Repository<Listing>,
    @InjectRepository(Notification) private notifications: Repository<Notification>,
  ) {}

  @Cron('0 2 * * *') // 06:00 in the UAE
  async daily(): Promise<void> {
    try {
      const r = await this.run();
      this.logger.log(`Expiry: ${r.backfilled} dated, ${r.reminded} reminded, ${r.expired} expired`);
    } catch (error) {
      this.logger.error(`Expiry job failed: ${(error as Error).message}`);
    }
  }

  async run(now = new Date()): Promise<{ backfilled: number; reminded: number; expired: number }> {
    const live = `status IN ('active', 'reserved')`;
    // 1. Ads with no end date get one: 90 days after publishing, but never less than a week away.
    const backfilled = await this.listings.query(
      `UPDATE listings SET "expiresAt" = GREATEST(coalesce("publishedAt", "createdAt") + interval '${AD_LIFETIME_DAYS} days', $1::timestamptz + interval '7 days')
        WHERE ${live} AND "expiresAt" IS NULL`,
      [now],
    );

    // 2. Remind sellers whose ad ends within 3 days (or has already passed without a reminder).
    const due: { id: number; userId: number; title: string; expiresAt: Date }[] = await this.listings.query(
      `SELECT l.id, l."userId", l.title, l."expiresAt" FROM listings l
        WHERE l.${live} AND l."expiresAt" <= $1::timestamptz + interval '${REMIND_DAYS} days'
          AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n."userId" = l."userId" AND n.topic = '${EXPIRY_TOPIC}'
                           AND n.body LIKE '%/listings/' || l.id AND n."createdAt" > l."expiresAt" - interval '${RENEW_WINDOW_DAYS} days')
        LIMIT 2000`,
      [now],
    );
    for (const ad of due) {
      // Nobody loses an ad without notice: if the end is under 3 days away, move it to 3 days.
      const minEnd = new Date(now.getTime() + REMIND_DAYS * DAY);
      if (new Date(ad.expiresAt) < minEnd) await this.listings.update(ad.id, { expiresAt: minEnd });
      await this.notifications.save(
        this.notifications.create({
          userId: ad.userId,
          title: 'Your ad ends in 3 days',
          body: `"${ad.title}" will be taken off Suqly in 3 days. Renew it for free to keep it live for another ${AD_LIFETIME_DAYS} days. /listings/${ad.id}`,
          topic: EXPIRY_TOPIC,
          isRead: false,
        }),
      );
    }

    // 3. Take ads past their end date off the site (only those that were reminded).
    const expiring: { id: number; userId: number; title: string }[] = await this.listings.query(
      `UPDATE listings l SET status = 'expired'
        WHERE l.${live} AND l."expiresAt" < $1
          AND EXISTS (SELECT 1 FROM notifications n WHERE n."userId" = l."userId" AND n.topic = '${EXPIRY_TOPIC}' AND n.body LIKE '%/listings/' || l.id)
        RETURNING l.id, l."userId", l.title`,
      [now],
    ).then((r: unknown) => (Array.isArray(r) && Array.isArray(r[0]) ? r[0] : (r as never[])));
    for (const ad of expiring) {
      await this.notifications.save(
        this.notifications.create({
          userId: ad.userId,
          title: 'Your ad has ended',
          body: `"${ad.title}" is no longer on Suqly. Still selling? Publish it again for free from the ad page. /listings/${ad.id}`,
          topic: EXPIRED_TOPIC,
          isRead: false,
        }),
      );
    }
    const count = (r: unknown) => (Array.isArray(r) ? Number(r[1] ?? 0) : 0);
    return { backfilled: count(backfilled), reminded: due.length, expired: expiring.length };
  }

  // Free renewal: another 90 days. Live ads can renew in their last 14 days; ended ads any time.
  async renew(id: number, userId: number) {
    const ad = await this.listings.findOne({ where: { id } });
    if (!ad) throw new NotFoundException('Listing not found');
    if (ad.userId !== userId) throw new ForbiddenException('Only the seller can renew this ad');
    const now = Date.now();
    if (ad.status === 'expired') {
      ad.status = 'active';
    } else if (ad.status === 'active' || ad.status === 'reserved') {
      if (ad.expiresAt && new Date(ad.expiresAt).getTime() - now > RENEW_WINDOW_DAYS * DAY) {
        throw new BadRequestException(`This ad is live until ${new Date(ad.expiresAt).toLocaleDateString('en-GB')}. You can renew it in its last ${RENEW_WINDOW_DAYS} days.`);
      }
    } else {
      throw new BadRequestException('Only live or ended ads can be renewed.');
    }
    ad.expiresAt = new Date(now + AD_LIFETIME_DAYS * DAY);
    await this.listings.save(ad);
    return { id: ad.id, status: ad.status, expiresAt: ad.expiresAt };
  }
}
