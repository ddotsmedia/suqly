import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PhotoHash } from './photo-hash.entity';
import { ListingImage } from './listing-image.entity';
import { ModerationService } from '../moderation/moderation.service';
import { isDistinctive, photoFingerprint, SAME_PHOTO_MAX_DISTANCE } from './photo-fingerprint';

export const COPIED_PHOTO_REASON = 'Photo matches another seller\'s ad';

// Free copied-photo check: flags an ad for moderator review when one of its photos is the same as
// a photo in a different seller's ad (a common sign of a scam or a stolen ad). It never blocks or
// removes anything, and failures are logged and ignored so uploads and publishing always work.
@Injectable()
export class PhotoCheckService {
  private readonly logger = new Logger(PhotoCheckService.name);

  constructor(
    @InjectRepository(PhotoHash) private readonly hashes: Repository<PhotoHash>,
    @InjectRepository(ListingImage) private readonly images: Repository<ListingImage>,
    private readonly moderation: ModerationService,
  ) {}

  async record(userId: number, url: string, original: Buffer): Promise<void> {
    try {
      const hash = await photoFingerprint(original);
      await this.hashes.upsert({ userId, url, hash }, ['url']);
    } catch (e) {
      this.logger.warn(`Photo fingerprint skipped: ${(e as Error).message}`);
    }
  }

  /** Id of another seller's ad that uses one of this ad's photos, or null. */
  async findCopy(listingId: number, ownerId: number): Promise<number | null> {
    const own = await this.hashes.query(
      `SELECT h.hash FROM photo_hashes h JOIN listing_images i ON i."fullUrl" = h.url WHERE i."listingId" = $1`,
      [listingId],
    );
    for (const { hash } of own as { hash: string }[]) {
      if (!isDistinctive(hash)) continue;
      const rows = await this.hashes.query(
        `SELECT i."listingId" AS id FROM photo_hashes h
           JOIN listing_images i ON i."fullUrl" = h.url
           JOIN listings l ON l.id = i."listingId"
          WHERE l."userId" <> $1 AND h."userId" <> $1 AND i."listingId" <> $2
            AND bit_count(('x' || h.hash)::bit(64) # ('x' || $3)::bit(64)) <= $4
          ORDER BY i."listingId" ASC LIMIT 1`,
        [ownerId, listingId, hash, SAME_PHOTO_MAX_DISTANCE],
      );
      if (rows.length) return Number(rows[0].id);
    }
    return null;
  }

  async flagIfCopied(listingId: number, ownerId: number): Promise<void> {
    try {
      const other = await this.findCopy(listingId, ownerId);
      if (other === null) return;
      if (await this.moderation.hasOpenFlagLike(listingId, COPIED_PHOTO_REASON)) return;
      await this.moderation.flagListing(listingId, `${COPIED_PHOTO_REASON} (#${other})`);
    } catch (e) {
      this.logger.warn(`Copied-photo check skipped for listing ${listingId}: ${(e as Error).message}`);
    }
  }
}
