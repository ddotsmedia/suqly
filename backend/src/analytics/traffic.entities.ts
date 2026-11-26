import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

// Daily traffic summaries (UAE calendar day). Written every few minutes from in-memory counters,
// so the database holds one small row per day / page / ad, never one row per visit or any
// visitor identifier. Added 26 Nov 2026 (owner-approved).

@Entity('traffic_days')
export class TrafficDay {
  @PrimaryColumn({ type: 'date' })
  day: string;

  @Column({ type: 'integer', default: 0, name: 'page_views' })
  pageViews: number;

  // Distinct visitors that day (daily-salted hash of IP + browser, counted in memory only).
  @Column({ type: 'integer', default: 0 })
  visitors: number;

  @Column({ type: 'integer', default: 0, name: 'api_requests' })
  apiRequests: number;

  @Column({ type: 'integer', default: 0, name: 'api_errors' })
  apiErrors: number;
}

@Entity('traffic_pages')
@Index('idx_traffic_pages_day', ['day'])
export class TrafficPage {
  @PrimaryColumn({ type: 'date' })
  day: string;

  // Normalised path with ids grouped, e.g. /listings/:id
  @PrimaryColumn({ type: 'varchar', length: 200 })
  path: string;

  @Column({ type: 'integer', default: 0 })
  views: number;
}

@Entity('listing_view_days')
@Index('idx_listing_view_days_day', ['day'])
export class ListingViewDay {
  @PrimaryColumn({ type: 'integer', name: 'listing_id' })
  listingId: number;

  @PrimaryColumn({ type: 'date' })
  day: string;

  @Column({ type: 'integer', default: 0 })
  views: number;
}
