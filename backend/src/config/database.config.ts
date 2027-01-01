import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { SafeTypeOrmLogger } from './safe-typeorm.logger';
import { User } from '../users/user.entity';
import { Listing } from '../listings/listing.entity';
import { ListingImage } from '../listings/listing-image.entity';
import { PhotoHash } from '../listings/photo-hash.entity';
import { Message } from '../messages/message.entity';
import { Review } from '../reviews/review.entity';
import { ModerationQueue } from '../moderation/moderation-queue.entity';
import { Transaction } from '../payments/transaction.entity';
import { PushSubscription } from '../notifications/push-subscription.entity';
import { Notification } from '../notifications/notification.entity';
import { Payout, StripeConnectAccount } from '../payouts/payout.entity';
import { SubscriptionTier, SellerSubscription, SavedSearch, AuditLog } from '../subscriptions/subscription.entity';
import { WishlistItem, WishlistShare } from '../listings/wishlist.entity';
import { SavedSearch as ListingSavedSearch } from '../listings/saved-search.entity';
import { FeaturedListing } from '../listings/featured-listing.entity';
import { ListingPriceHistory } from '../listings/listing-price-history.entity';
import { Block } from '../blocks/block.entity';
import { SiteSetting } from '../settings/site-setting.entity';
import { ListingQuestion, Referral, WantedPost } from '../community/community.entities';
import { JobApplication, JobCv, JobProfile } from '../applications/job.entities';
import { EmployerProfile } from '../applications/employer.entity';
import { Booking } from '../bookings/booking.entity';
import { ListingViewDay, TrafficDay, TrafficPage } from '../analytics/traffic.entities';
import { AiUsage } from '../ai/ai-usage.entity';
import { MovingSale, TrackLink, TrackSignup } from '../growth/growth.entities';
import { ContactReveal } from '../listings/contact-reveal.entity';

export const databaseConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.DB_NAME || 'suqly_dev',
  entities: [
    // Added 1 Jan 2027 (owner request): tracking links and Leaving UAE sales (new tables only).
    TrackLink,
    TrackSignup,
    MovingSale,
    // Added 24 Dec 2026 (owner-approved): Call / WhatsApp taps on ads.
    ContactReveal,
    // Added 26 Nov 2026 (owner-approved): daily traffic summaries.
    TrafficDay,
    TrafficPage,
    ListingViewDay,
    // Added 26 Nov 2026 (owner-approved): AI usage for the monthly spending cap.
    AiUsage,
    User,
    Listing,
    ListingImage,
    PhotoHash,
    Message,
    Review,
    ModerationQueue,
    Transaction,
    PushSubscription,
    Notification,
    Payout,
    StripeConnectAccount,
    SubscriptionTier,
    SellerSubscription,
    SavedSearch,
    AuditLog,
    // Registered 16 Nov 2026 (owner-approved): these modules already used them, but the
    // tables were never created, so wishlist, saved searches, featured listings, price
    // history and blocking all returned 500.
    WishlistItem,
    WishlistShare,
    ListingSavedSearch,
    FeaturedListing,
    ListingPriceHistory,
    Block,
    // Added 20 Nov 2026 (owner-approved): homepage manager settings.
    SiteSetting,
    // Added 20 Nov 2026 (owner-approved): Wanted posts, public questions on ads, invites.
    WantedPost,
    ListingQuestion,
    Referral,
    // Added 28 Nov 2026 (owner request): job profiles, CVs and applications (new tables only).
    JobProfile,
    JobCv,
    JobApplication,
    EmployerProfile,
    // Added 28 Nov 2026 (owner request): service bookings (new table only).
    Booking,
  ],
  migrations: ['src/database/migrations/*.ts'],
  migrationsRun: process.env.DB_RUN_MIGRATIONS === 'true',
  // Still load-bearing: production has no migration runner yet, so the schema is built by sync.
  // Turning this off is tracked separately (audit T2) and needs a schema baseline and backup first.
  synchronize: true,
  // Errors, slow queries, schema and migration messages only; parameters are never logged (audit T3).
  logging: ['error', 'warn', 'schema', 'migration'],
  logger: new SafeTypeOrmLogger(),
  maxQueryExecutionTime: 5000,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  retryAttempts: 0,
};
