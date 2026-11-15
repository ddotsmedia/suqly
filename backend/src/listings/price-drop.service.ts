import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { WishlistItem } from './wishlist.entity';
import { Notification } from '../notifications/notification.entity';

export const PRICE_DROP_TOPIC = 'price_drop';

function aed(n: number): string {
  return `AED ${Math.round(n).toLocaleString('en-US')}`;
}

// Tells everyone who saved a listing when its seller lowers the price.
// Uses the existing wishlist_items and notifications tables; no schema change.
@Injectable()
export class PriceDropService {
  private readonly logger = new Logger(PriceDropService.name);

  constructor(
    @InjectRepository(WishlistItem) private wishlistRepository: Repository<WishlistItem>,
    @InjectRepository(Notification) private notificationRepository: Repository<Notification>,
  ) {}

  // Returns how many people were notified. Never throws: a failed alert must not fail the edit.
  async notify(
    listing: { id: number; userId: number; title: string; status: string },
    oldPrice: unknown,
    newPrice: unknown,
  ): Promise<number> {
    const before = Number(oldPrice);
    const after = Number(newPrice);
    if (listing.status !== 'active') return 0;
    if (!Number.isFinite(before) || !Number.isFinite(after) || before <= 0 || after <= 0 || after >= before) return 0;

    try {
      const savers = await this.wishlistRepository.find({
        where: { listingId: listing.id, userId: Not(listing.userId) },
        select: ['userId'],
      });
      const userIds = Array.from(new Set(savers.map((s) => Number(s.userId))));
      if (userIds.length === 0) return 0;

      const pct = Math.round(((before - after) / before) * 100);
      const title = `Price drop: ${listing.title}`.slice(0, 255);
      const body = `Now ${aed(after)}, down from ${aed(before)}${pct > 0 ? ` (${pct}% less)` : ''}. /listings/${listing.id}`;
      await this.notificationRepository.save(
        userIds.map((userId) =>
          this.notificationRepository.create({ userId, title, body, topic: PRICE_DROP_TOPIC, isRead: false }),
        ),
      );
      return userIds.length;
    } catch (err) {
      this.logger.warn(`Price-drop alerts failed for listing ${listing.id}: ${(err as Error).message}`);
      return 0;
    }
  }
}
