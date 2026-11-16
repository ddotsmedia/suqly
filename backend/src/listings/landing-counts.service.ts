import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Listing } from './listing.entity';

// Live-ad counts for the SEO landing pages (car make × emirate, property purpose × emirate × type).
// The site fetches this once an hour and uses it to keep empty landing pages out of search
// results, instead of one request per page against the shared rate limit.

export interface LandingCounts {
  motors: Record<string, number>; // "toyota|dubai"
  property: Record<string, number>; // "rent|dubai|apartment"
}

export const landingKey = (...parts: (string | null | undefined)[]) => parts.map((p) => String(p ?? '').trim().toLowerCase()).join('|');

export function toCounts(rows: { k1: string | null; k2: string | null; k3?: string | null; count: string | number }[], withThird: boolean) {
  const out: Record<string, number> = {};
  for (const r of rows) {
    if (!r.k1 || !r.k2 || (withThird && !r.k3)) continue;
    const key = withThird ? landingKey(r.k1, r.k2, r.k3) : landingKey(r.k1, r.k2);
    out[key] = (out[key] ?? 0) + (Number(r.count) || 0);
  }
  return out;
}

@Injectable()
export class LandingCountsService {
  constructor(@InjectRepository(Listing) private listings: Repository<Listing>) {}

  async counts(): Promise<LandingCounts> {
    const motors = await this.listings
      .createQueryBuilder('l')
      .select("LOWER(TRIM(l.attributes->>'make'))", 'k1')
      .addSelect('l.emirate::text', 'k2')
      .addSelect('COUNT(*)', 'count')
      .where("l.status = 'active'")
      .andWhere("l.category = 'motors'")
      .groupBy('k1')
      .addGroupBy('k2')
      .getRawMany();
    const property = await this.listings
      .createQueryBuilder('l')
      .select("LOWER(l.attributes->>'purpose')", 'k1')
      .addSelect('l.emirate::text', 'k2')
      .addSelect("LOWER(l.attributes->>'propertyType')", 'k3')
      .addSelect('COUNT(*)', 'count')
      .where("l.status = 'active'")
      .andWhere("l.category = 'property'")
      .groupBy('k1')
      .addGroupBy('k2')
      .addGroupBy('k3')
      .getRawMany();
    return { motors: toCounts(motors, false), property: toCounts(property, true) };
  }
}
