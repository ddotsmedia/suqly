import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Listing } from '../listings/listing.entity';
import { DELETED_USERNAME_PREFIX } from './account.service';

// A "store" is a shop or dealer: a seller with several live ads, or a merchant, paid-tier or
// verified seller with at least one live ad.
export const STORE_MIN_LISTINGS = 3;
const MAX_STORES = 60;

export interface StoreRow {
  id: string | number;
  displayName: string | null;
  avatarUrl: string | null;
  sellerBio: string | null;
  profileVerified: boolean | null;
  premiumTier: string | null;
  role: string | null;
  createdAt: Date;
  listingsCount: string | number;
  topCategory: string | null;
  emirates: string[] | null;
  coverImage: string | null;
}

export interface StoreSummary {
  id: number;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
  verified: boolean;
  premium: boolean;
  listingsCount: number;
  topCategory: string | null;
  emirates: string[];
  coverImage: string | null;
  joinedAt: Date;
}

export function toStoreSummary(r: StoreRow): StoreSummary {
  const bio = r.sellerBio?.trim() || null;
  return {
    id: Number(r.id),
    displayName: r.displayName?.trim() || 'Suqly store',
    avatarUrl: r.avatarUrl || null,
    bio: bio && bio.length > 160 ? `${bio.slice(0, 157)}…` : bio,
    verified: Boolean(r.profileVerified),
    premium: (Boolean(r.premiumTier) && r.premiumTier !== 'free') || r.role === 'merchant',
    listingsCount: Number(r.listingsCount) || 0,
    topCategory: r.topCategory || null,
    emirates: Array.isArray(r.emirates) ? r.emirates.filter(Boolean) : [],
    coverImage: r.coverImage || null,
    joinedAt: r.createdAt,
  };
}

@Injectable()
export class StoresService {
  constructor(@InjectRepository(Listing) private listings: Repository<Listing>) {}

  async list(filters: { emirate?: string; category?: string; q?: string }): Promise<StoreSummary[]> {
    const qb = this.listings
      .createQueryBuilder('l')
      .innerJoin('l.user', 'u')
      .select('u.id', 'id')
      .addSelect('u.displayName', 'displayName')
      .addSelect('u.avatarUrl', 'avatarUrl')
      .addSelect('u.sellerBio', 'sellerBio')
      .addSelect('u.profileVerified', 'profileVerified')
      .addSelect('u.premiumTier', 'premiumTier')
      .addSelect('u.role', 'role')
      .addSelect('u.createdAt', 'createdAt')
      .addSelect('COUNT(l.id)', 'listingsCount')
      .addSelect('MODE() WITHIN GROUP (ORDER BY l.category::text)', 'topCategory')
      .addSelect('ARRAY_AGG(DISTINCT l.emirate::text)', 'emirates')
      .addSelect(
        `(SELECT COALESCE(i."thumbnailUrl", i."fullUrl") FROM listing_images i JOIN listings l2 ON l2.id = i."listingId"
          WHERE l2."userId" = u.id AND l2.status = 'active' ORDER BY l2."publishedAt" DESC NULLS LAST, i.id LIMIT 1)`,
        'coverImage',
      )
      .where("l.status = 'active'")
      .andWhere('u.username NOT LIKE :deleted', { deleted: `${DELETED_USERNAME_PREFIX}%` })
      .groupBy('u.id')
      .having(
        `COUNT(l.id) >= :min OR BOOL_OR(u.premium_tier <> 'free') OR BOOL_OR(u.role = 'merchant') OR BOOL_OR(u.profile_verified)`,
        { min: STORE_MIN_LISTINGS },
      )
      .orderBy('BOOL_OR(u.profile_verified)', 'DESC')
      .addOrderBy('COUNT(l.id)', 'DESC')
      .limit(MAX_STORES);

    if (filters.emirate) qb.andWhere('l.emirate = :emirate', { emirate: filters.emirate });
    if (filters.category) qb.andWhere('l.category = :category', { category: filters.category });
    const q = typeof filters.q === 'string' ? filters.q.trim().slice(0, 60) : '';
    if (q) {
      const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
      qb.andWhere('u.displayName ILIKE :q', { q: like });
    }

    const rows = await qb.getRawMany<StoreRow>();
    return rows.map(toStoreSummary);
  }
}
