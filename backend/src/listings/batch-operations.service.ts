import {
  Injectable,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Listing } from './listing.entity';
import { FeaturedListing } from './featured-listing.entity';
import { LISTING_EMIRATES } from './listings.service';

interface BatchEditUpdates {
  price?: number;
  category?: string;
  emirate?: string;
  community?: string;
  description?: string;
}

export interface BatchResult {
  updated_count: number;
  failed_count?: number;
  errors?: Array<{ listingId: number; error: string }>;
}


// Batch requests carry user-supplied ids and fields, so both are checked here rather than trusted.
export function normaliseIds(ids: unknown, max: number): number[] {
  if (!Array.isArray(ids) || ids.length === 0) throw new BadRequestException('No listings specified');
  const out = [...new Set(ids.map((x) => Number(x)))];
  if (out.some((n) => !Number.isInteger(n) || n <= 0)) throw new BadRequestException('Invalid listing id');
  if (out.length > max) throw new BadRequestException(`Maximum ${max} listings per batch`);
  return out;
}

// Only these fields can be changed in bulk. Anything else in the body (status, userId,
// moderation flags...) is ignored, so a batch edit can never do more than a single edit.
export function pickBatchEdit(input: unknown): Partial<Pick<Listing, 'price' | 'emirate' | 'community' | 'description'>> {
  const u = (input ?? {}) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  if (u.price !== undefined) {
    const n = Number(u.price);
    if (!Number.isFinite(n) || n < 0) throw new BadRequestException('Invalid price');
    out.price = n;
  }
  if (u.emirate !== undefined) {
    if (!LISTING_EMIRATES.includes(String(u.emirate))) throw new BadRequestException('Invalid emirate');
    out.emirate = u.emirate;
  }
  if (u.community !== undefined) out.community = String(u.community).trim().slice(0, 100);
  if (u.description !== undefined) out.description = String(u.description).slice(0, 5000);
  if (!Object.keys(out).length) throw new BadRequestException('No updates specified');
  return out as any;
}

// Sellers may pause, resume or mark their own ads sold. Drafts, ads under review and ads held
// by moderation can't be switched on from here.
const STATUS_ALIASES: Record<string, string> = { inactive: 'paused' };
export function nextBatchStatus(current: string, requested: string): string | null {
  const to = STATUS_ALIASES[requested] ?? requested;
  const allowed: Record<string, string[]> = { active: ['paused', 'sold'], paused: ['active', 'sold'] };
  return allowed[current]?.includes(to) ? to : null;
}

@Injectable()
export class BatchOperationsService {
  constructor(
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
    @InjectRepository(FeaturedListing)
    private featuredListingsRepository: Repository<FeaturedListing>,
  ) {}

  async batchEdit(
    listingIds: number[],
    updates: BatchEditUpdates,
    userId: number,
  ): Promise<BatchResult> {
    const ids = normaliseIds(listingIds, 100);
    const changes = pickBatchEdit(updates);

    const listings = await this.listingsRepository.find({ where: { id: In(ids) } });

    let updated = 0;
    const errors: Array<{ listingId: number; error: string }> = [];

    for (const listingId of ids) {
      try {
        const listing = listings.find((l) => l.id === listingId);
        if (!listing) {
          errors.push({ listingId, error: 'Listing not found' });
          continue;
        }

        if (listing.userId !== userId) {
          errors.push({ listingId, error: 'Not authorized' });
          continue;
        }

        Object.assign(listing, changes);
        await this.listingsRepository.save(listing);
        updated++;
      } catch (error) {
        errors.push({
          listingId,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    return {
      updated_count: updated,
      failed_count: errors.length,
      errors: errors.length > 0 ? errors : undefined,
    };
  }

  async batchFeature(
    listingIds: number[],
    tier: 'free' | 'premium',
    userId: number,
  ): Promise<BatchResult> {
    const ids = normaliseIds(listingIds, 50);
    const listings = await this.listingsRepository.find({ where: { id: In(ids) } });

    let updated = 0;
    const errors: Array<{ listingId: number; error: string }> = [];

    for (const listingId of ids) {
      try {
        const listing = listings.find((l) => l.id === listingId);
        if (!listing) {
          errors.push({ listingId, error: 'Listing not found' });
          continue;
        }

        if (listing.userId !== userId) {
          errors.push({ listingId, error: 'Not authorized' });
          continue;
        }

        const existingFeature = await this.featuredListingsRepository.findOne({
          where: { listingId },
        });

        if (existingFeature) {
          existingFeature.priceTier = tier;
          existingFeature.expiresAt = new Date(Date.now() + (tier === 'premium' ? 7 : 3) * 24 * 60 * 60 * 1000);
          await this.featuredListingsRepository.save(existingFeature);
        } else {
          const featured = this.featuredListingsRepository.create({
            listingId,
            priceTier: tier,
            expiresAt: new Date(Date.now() + (tier === 'premium' ? 7 : 3) * 24 * 60 * 60 * 1000),
          });
          await this.featuredListingsRepository.save(featured);
        }

        updated++;
      } catch (error) {
        errors.push({
          listingId,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    return {
      updated_count: updated,
      failed_count: errors.length,
      errors: errors.length > 0 ? errors : undefined,
    };
  }

  async batchDelete(
    listingIds: number[],
    userId: number,
  ): Promise<BatchResult> {
    const ids = normaliseIds(listingIds, 100);
    const listings = await this.listingsRepository.find({ where: { id: In(ids) } });

    let deleted = 0;
    const errors: Array<{ listingId: number; error: string }> = [];

    for (const listingId of ids) {
      try {
        const listing = listings.find((l) => l.id === listingId);
        if (!listing) {
          errors.push({ listingId, error: 'Listing not found' });
          continue;
        }

        if (listing.userId !== userId) {
          errors.push({ listingId, error: 'Not authorized' });
          continue;
        }

        await this.listingsRepository.remove(listing);
        deleted++;
      } catch (error) {
        errors.push({
          listingId,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    return {
      updated_count: deleted,
      failed_count: errors.length,
      errors: errors.length > 0 ? errors : undefined,
    };
  }

  async batchStatusChange(
    listingIds: number[],
    status: 'active' | 'paused' | 'sold' | 'inactive',
    userId: number,
  ): Promise<BatchResult> {
    const ids = normaliseIds(listingIds, 100);
    const validStatuses = ['active', 'paused', 'sold', 'inactive'];
    if (!validStatuses.includes(status)) {
      throw new BadRequestException(`Invalid status: ${status}`);
    }

    const listings = await this.listingsRepository.find({ where: { id: In(ids) } });

    let updated = 0;
    const errors: Array<{ listingId: number; error: string }> = [];

    for (const listingId of ids) {
      try {
        const listing = listings.find((l) => l.id === listingId);
        if (!listing) {
          errors.push({ listingId, error: 'Listing not found' });
          continue;
        }

        if (listing.userId !== userId) {
          errors.push({ listingId, error: 'Not authorized' });
          continue;
        }

        const next = nextBatchStatus(listing.status, status);
        if (!next) {
          errors.push({ listingId, error: `Cannot change a ${listing.status} listing to ${status}` });
          continue;
        }
        listing.status = next as Listing['status'];
        await this.listingsRepository.save(listing);
        updated++;
      } catch (error) {
        errors.push({
          listingId,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    return {
      updated_count: updated,
      failed_count: errors.length,
      errors: errors.length > 0 ? errors : undefined,
    };
  }

  async batchRenew(listingIds: number[], userId: number): Promise<BatchResult> {
    const ids = normaliseIds(listingIds, 50);
    const listings = await this.listingsRepository.find({ where: { id: In(ids) } });

    let renewed = 0;
    const errors: Array<{ listingId: number; error: string }> = [];

    for (const listingId of ids) {
      try {
        const listing = listings.find((l) => l.id === listingId);
        if (!listing) {
          errors.push({ listingId, error: 'Listing not found' });
          continue;
        }

        if (listing.userId !== userId) {
          errors.push({ listingId, error: 'Not authorized' });
          continue;
        }

        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 30);
        listing.expiresAt = expiresAt;
        await this.listingsRepository.save(listing);
        renewed++;
      } catch (error) {
        errors.push({
          listingId,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    return {
      updated_count: renewed,
      failed_count: errors.length,
      errors: errors.length > 0 ? errors : undefined,
    };
  }

  validateBatchSize(count: number, maxSize: number = 100): void {
    if (count > maxSize) {
      throw new BadRequestException(
        `Maximum ${maxSize} listings per batch operation`,
      );
    }
  }
}
