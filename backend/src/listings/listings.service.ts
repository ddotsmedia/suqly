import { trafficBuffer } from '../analytics/traffic-buffer';
import { isOwnStoredUrl } from '../storage/storage.service';
import { attributeFilterClauses, sanitizeAttributes } from './listing-attributes';
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Listing } from './listing.entity';
import { WishlistItem } from './wishlist.entity';
import { FeaturedListing } from './featured-listing.entity';
import { Review } from '../reviews/review.entity';
import { Transaction } from '../payments/transaction.entity';
import { ListingImage } from './listing-image.entity';
import { ListingPriceHistory } from './listing-price-history.entity';
import { PriceDropService } from './price-drop.service';
import { UsersService } from '../users/users.service';
import { ImageCompressionService } from './image-compression.service';
import { ModerationService } from '../moderation/moderation.service';
import { SettingsService } from '../settings/settings.service';
import * as crypto from 'crypto';
import { PhotoCheckService } from './photo-check.service';
import { isValidSubcategory } from './subcategories';
import { LISTING_IMAGES_MAX } from './listing-limits';
import { TradeLicenceService } from './trade-licence.service';

export const LISTING_CONDITIONS = ['new', 'like-new', 'used', 'for-parts'];

// Browse sort keys mapped to a fixed column and direction; unknown keys fall back to newest.
export const LISTING_SORTS: Record<string, [string, 'ASC' | 'DESC']> = {
  newest: ['listing.publishedAt', 'DESC'],
  'price-asc': ['listing.price', 'ASC'],
  'price-desc': ['listing.price', 'DESC'],
};

export const POSTED_WITHIN_MS: Record<string, number> = {
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
};

// Must match the emirate enum on the listings table; anything else is a 400, not a database error.
export const LISTING_EMIRATES = ['dubai', 'abudhabi', 'sharjah', 'ajman', 'umm_al_quwain', 'ras_al_khaimah', 'fujairah', 'al_ain'];

// Fields a seller may set on create or edit. Everything else (owner, status, slug, counters,
// coordinates, dates) is server-controlled.
const LISTING_EDITABLE_FIELDS = ['title', 'description', 'category', 'subcategory', 'emirate', 'community', 'publicLocation', 'price', 'currency', 'condition'];

export const LISTING_CATEGORIES = ['goods', 'property', 'motors', 'jobs', 'services', 'businesses'];
export const LISTING_TITLE_MIN = 5;
export const LISTING_TITLE_MAX = 200;
export const LISTING_DESCRIPTION_MAX = 5000;
export const LISTING_PRICE_MAX = 999_999_999; // the price column is decimal(12,2)
export { LISTING_IMAGES_MAX } from './listing-limits';
// Owners can publish from these; held or in-review ads go through moderation and appeals instead.
export const PUBLISHABLE_STATUSES = ['draft', 'paused', 'expired'];

// Checks seller input with clear messages instead of database errors. On edit only the sent
// fields are checked. Returns the cleaned values to store.
export function validateListingInput(data: any, partial = false): Record<string, any> {
  const out: Record<string, any> = {};
  const has = (k: string) => data?.[k] !== undefined;
  if (!partial || has('category')) {
    if (!LISTING_CATEGORIES.includes(data?.category)) throw new BadRequestException('Choose a valid category.');
  }
  if (!partial || has('title')) {
    const title = typeof data?.title === 'string' ? data.title.replace(/\s+/g, ' ').trim() : '';
    if (title.length < LISTING_TITLE_MIN) throw new BadRequestException(`The title must be at least ${LISTING_TITLE_MIN} characters.`);
    if (title.length > LISTING_TITLE_MAX) throw new BadRequestException(`The title must be at most ${LISTING_TITLE_MAX} characters.`);
    out.title = title;
  }
  if (has('description') && data.description !== null) {
    const d = String(data.description).trim();
    if (d.length > LISTING_DESCRIPTION_MAX) throw new BadRequestException(`The description must be at most ${LISTING_DESCRIPTION_MAX} characters.`);
    out.description = d || null;
  }
  if (has('price') && data.price !== null && data.price !== '') {
    const price = typeof data.price === 'number' ? data.price : Number(String(data.price).replace(/,/g, ''));
    if (!Number.isFinite(price) || price < 0) throw new BadRequestException('Enter a price of 0 or more.');
    if (price > LISTING_PRICE_MAX) throw new BadRequestException('That price is too high. Check the number of zeros.');
    out.price = Math.round(price * 100) / 100;
  }
  if (has('community') && data.community !== null && String(data.community).length > 100) {
    throw new BadRequestException('The area name must be at most 100 characters.');
  }
  return out;
}

export const BUMP_INTERVAL_DAYS = 7;

export function bumpAvailability(publishedAt: Date | string | null | undefined, now = new Date()): { canBump: boolean; nextAt: Date | null } {
  if (!publishedAt) return { canBump: true, nextAt: null };
  const next = new Date(new Date(publishedAt).getTime() + BUMP_INTERVAL_DAYS * 86_400_000);
  return next <= now ? { canBump: true, nextAt: null } : { canBump: false, nextAt: next };
}

@Injectable()
export class ListingsService {
  constructor(
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
    @InjectRepository(ListingImage)
    private imagesRepository: Repository<ListingImage>,
    @InjectRepository(ListingPriceHistory)
    private priceHistoryRepository: Repository<ListingPriceHistory>,
    private usersService: UsersService,
    private imageCompressionService: ImageCompressionService,
    private moderationService: ModerationService,
    @Optional() private priceDropService?: PriceDropService,
    @Optional() private settingsService?: SettingsService,
    @Optional() private photoCheck?: PhotoCheckService,
    @Optional() private tradeLicence?: TradeLicenceService,
  ) {}

  async create(
    userId: number,
    createData: any,
  ): Promise<any> {
    const user = await this.usersService.findById(userId);
    const clean = validateListingInput(createData);
    await this.tradeLicence?.assertCanPost(user, createData?.category);

    if (createData.subcategory && !isValidSubcategory(createData.category, createData.subcategory)) {
      throw new BadRequestException(`Invalid subcategory for category ${createData.category}`);
    }

    if (createData.condition && !LISTING_CONDITIONS.includes(createData.condition)) {
      throw new BadRequestException(`Invalid condition: ${createData.condition}`);
    }

    if (!LISTING_EMIRATES.includes(createData.emirate)) {
      throw new BadRequestException('Invalid emirate');
    }

    // Only seller-editable fields are taken from the request, so counters, coordinates,
    // status and dates cannot be set by a client.
    const fields: Record<string, any> = {};
    for (const key of LISTING_EDITABLE_FIELDS) {
      if (createData[key] !== undefined) fields[key] = createData[key];
    }
    Object.assign(fields, clean);
    fields.attributes = sanitizeAttributes(createData.category, createData.attributes, createData.subcategory);

    const listingData = this.listingsRepository.create({
      ...fields,
      userId,
      status: 'draft',
      slug: this.generateSlug(clean.title),
    }) as unknown as Listing;

    const saved = await this.listingsRepository.save(listingData);
    const savedListing = saved as unknown as Listing;
    // Drafts are private; automatic checks run when the ad is published.

    const listing = await this.findById(savedListing.id);

    const duplicateCheck = await this.checkForDuplicates(userId, savedListing.title);
    const result: any = listing;
    if (duplicateCheck.isDuplicate) {
      result.warnings = { duplicate: duplicateCheck.message };
    }

    return result;
  }

  async findByUser(userId: number): Promise<Listing[]> {
    return this.listingsRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async findAll(filters: any, page = 1, limit = 20): Promise<any> {
    let query = this.listingsRepository.createQueryBuilder('listing')
      .leftJoinAndSelect('listing.user', 'user')
      .leftJoinAndSelect('listing.images', 'images')
      // Reserved ads stay in browse (with a badge) until they sell or go back to active.
      .where('listing.status IN (:...statuses)', { statuses: ['active', 'reserved'] });

    if (filters.category) {
      query = query.andWhere('listing.category = :category', {
        category: filters.category,
      });
    }

    if (filters.subcategory) {
      query = query.andWhere('listing.subcategory = :subcategory', {
        subcategory: filters.subcategory,
      });
    }

    if (filters.emirate) {
      query = query.andWhere('listing.emirate = :emirate', {
        emirate: filters.emirate,
      });
    }

    if (filters.community) {
      query = query.andWhere('listing.community = :community', {
        community: filters.community,
      });
    }

    if (filters.priceMin || filters.priceMax) {
      if (filters.priceMin) {
        query = query.andWhere('listing.price >= :priceMin', {
          priceMin: filters.priceMin,
        });
      }
      if (filters.priceMax) {
        query = query.andWhere('listing.price <= :priceMax', {
          priceMax: filters.priceMax,
        });
      }
    }

    const q = typeof filters.q === 'string' ? filters.q.trim().slice(0, 100) : '';
    if (q) {
      // Escape LIKE wildcards so user input is matched literally.
      const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
      query = query.andWhere('(listing.title ILIKE :q OR listing.description ILIKE :q)', { q: like });
    }

    if (filters.condition && LISTING_CONDITIONS.includes(filters.condition)) {
      query = query.andWhere('listing.condition = :condition', { condition: filters.condition });
    }

    for (const clause of attributeFilterClauses(filters)) {
      query = query.andWhere(clause.sql, clause.params);
    }

    // Free: goods and services offered at no cost (sellers enter 0).
    if (filters.free === true) {
      query = query.andWhere('listing.price = 0').andWhere("listing.category IN ('goods', 'services')");
    }

    // Price drops: a lower price than at any point in the last 60 days, cut within the last 30.
    if (filters.priceDropped === true) {
      query = query.andWhere(
        `listing.price > 0 AND EXISTS (SELECT 1 FROM listing_price_history h WHERE h."listingId" = listing.id AND h."changedAt" > now() - interval '60 days' AND h.price > listing.price)
         AND EXISTS (SELECT 1 FROM listing_price_history h2 WHERE h2."listingId" = listing.id AND h2."changedAt" > now() - interval '30 days')`,
      );
    }

    if (filters.hasPhotos === true) {
      query = query.andWhere('EXISTS (SELECT 1 FROM listing_images li WHERE li."listingId" = listing.id)');
    }

    const windowMs = POSTED_WITHIN_MS[filters.postedWithin as string];
    if (windowMs) {
      query = query.andWhere('listing.publishedAt >= :since', { since: new Date(Date.now() - windowMs) });
    }

    const total = await query.getCount();
    const [sortColumn, sortDir] = LISTING_SORTS[filters.sort as string] ?? LISTING_SORTS.newest;
    const listings = await query
      .orderBy(sortColumn, sortDir, 'NULLS LAST')
      .addOrderBy('listing.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();

    // For price drops, add the earlier (higher) price so cards can show "was AED X".
    if (filters.priceDropped === true && listings.length) {
      const was: { listingId: number; was: string }[] = await this.priceHistoryRepository.query(
        `SELECT "listingId", max(price) AS was FROM listing_price_history WHERE "listingId" = ANY($1) AND "changedAt" > now() - interval '60 days' GROUP BY "listingId"`,
        [listings.map((l) => l.id)],
      );
      const byId = new Map(was.map((w) => [Number(w.listingId), Number(w.was)]));
      for (const l of listings as (Listing & { previousPrice?: number })[]) {
        const prev = byId.get(l.id);
        if (prev && prev > Number(l.price)) l.previousPrice = prev;
      }
    }

    return {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
      data: listings,
    };
  }

  async findById(id: number): Promise<Listing> {
    // A non-numeric id (e.g. /listings/abc) is a missing listing, not a server error.
    if (!Number.isInteger(id) || id <= 0) throw new NotFoundException('Listing not found');
    const listing = await this.listingsRepository.findOne({
      where: { id },
      relations: ['user', 'images'],
    });

    if (!listing) {
      throw new NotFoundException(`Listing ${id} not found`);
    }

    return listing;
  }

  async findBySlug(slug: string): Promise<Listing> {
    const listing = await this.listingsRepository.findOne({
      where: { slug },
      relations: ['user', 'images'],
    });

    if (!listing) {
      throw new NotFoundException(`Listing not found`);
    }

    return listing;
  }

  async update(
    id: number,
    userId: number,
    updateData: any,
  ): Promise<Listing> {
    const listing = await this.findById(id);

    if (listing.userId !== userId) {
      throw new ForbiddenException('Cannot edit other user\'s listing');
    }

    // Only seller-editable fields. Ownership, status, slug and dates are never taken from the request.
    const editable = LISTING_EDITABLE_FIELDS;

    if (updateData.condition !== undefined && !LISTING_CONDITIONS.includes(updateData.condition)) {
      throw new BadRequestException(`Invalid condition: ${updateData.condition}`);
    }
    const cleanUpdate = validateListingInput(updateData, true);
    if (updateData.emirate !== undefined && !LISTING_EMIRATES.includes(updateData.emirate)) {
      throw new BadRequestException('Invalid emirate');
    }
    const changes: Record<string, any> = {};
    for (const key of editable) {
      if (updateData[key] !== undefined) changes[key] = updateData[key];
    }
    Object.assign(changes, cleanUpdate);
    // A goods item type belongs to its sub-category, so moving sub-category re-checks it.
    const subChanged = ['goods', 'motors'].includes(changes.category ?? listing.category) && changes.subcategory !== undefined && changes.subcategory !== listing.subcategory;
    if (updateData.attributes !== undefined || (changes.category && changes.category !== listing.category) || subChanged) {
      changes.attributes = sanitizeAttributes(
        changes.category ?? listing.category,
        updateData.attributes ?? listing.attributes,
        changes.subcategory !== undefined ? changes.subcategory : listing.subcategory,
      );
    }

    // Regenerate slug if title changed
    if (changes.title && changes.title !== listing.title) {
      changes.slug = this.generateSlug(changes.title);
    }

    if (Object.keys(changes).length === 0) {
      return listing;
    }

    // A subcategory must belong to the listing's category. If the category changes
    // without a new subcategory, drop the old one rather than keep a mismatched value.
    const effectiveCategory = changes.category ?? listing.category;
    if (changes.category !== undefined && changes.subcategory === undefined && listing.subcategory) {
      if (!isValidSubcategory(effectiveCategory, listing.subcategory)) changes.subcategory = null;
    }
    const effectiveSub = changes.subcategory !== undefined ? changes.subcategory : listing.subcategory;
    if (effectiveSub && !isValidSubcategory(effectiveCategory, effectiveSub)) {
      throw new BadRequestException(`Invalid subcategory for category ${effectiveCategory}`);
    }

    await this.listingsRepository.update(id, changes);
    const updated = await this.findById(id);

    await this.moderationService.autoFlagListing(updated);

    if (changes.price) {
      await this.recordPriceChange(id, changes.price, changes.currency || 'AED', { price: listing.price, at: listing.publishedAt ?? listing.createdAt });
      await this.priceDropService?.notify(updated, listing.price, changes.price);
    }

    return updated;
  }

  private async recordPriceChange(listingId: number, price: number, currency: string, previous?: { price: number; at: Date }): Promise<void> {
    // The first change also records the starting price, so drops can be shown against it.
    if (previous && Number(previous.price) > 0 && !(await this.priceHistoryRepository.exist({ where: { listingId } }))) {
      await this.priceHistoryRepository.save(
        this.priceHistoryRepository.create({ listingId, price: previous.price, currency, changedAt: previous.at }),
      );
    }
    const history = this.priceHistoryRepository.create({
      listingId,
      price,
      currency,
    });
    await this.priceHistoryRepository.save(history);
  }

  async getPriceHistory(listingId: number): Promise<ListingPriceHistory[]> {
    return this.priceHistoryRepository.find({
      where: { listingId },
      order: { changedAt: 'DESC' },
    });
  }

  // Returns the ad's photo URLs so the caller can remove the files once the rows are gone.
  // asAdmin: Suqly staff removing someone else's ad (e.g. from Reports); the owner check is skipped.
  async delete(id: number, userId: number, opts: { asAdmin?: boolean } = {}): Promise<string[]> {
    const listing = await this.findById(id);

    if (!opts.asAdmin && listing.userId !== userId) {
      throw new ForbiddenException('Cannot delete other user\'s listing');
    }

    const photos = await this.imagesRepository.find({ where: { listingId: id } });
    await this.listingsRepository.manager.transaction(async (m) => {
      // Reviews and payments are the seller's record; keep them rather than deleting the ad.
      if ((await m.exists(Review, { where: { listingId: id } })) || (await m.exists(Transaction, { where: { listingId: id } }))) {
        throw new ConflictException('This ad has reviews or payments, so it cannot be deleted. Mark it sold or pause it instead.');
      }
      // Rows other people hold for this ad (saves, featuring) go with it; images, messages,
      // price history and reports are removed by their ON DELETE CASCADE.
      await m.delete(WishlistItem, { listingId: id });
      await m.delete(FeaturedListing, { listingId: id });
      await m.delete(Listing, { id });
    });
    return [...photos.flatMap((p) => [p.fullUrl, p.thumbnailUrl]), listing.videoUrl].filter((u): u is string => !!u);
  }

  async publish(id: number, userId: number): Promise<Listing> {
    const listing = await this.findById(id);

    if (listing.userId !== userId) {
      throw new ForbiddenException('Cannot publish other user\'s listing');
    }

    if (listing.status === 'active' || listing.status === 'reserved') return listing; // already live
    if (!PUBLISHABLE_STATUSES.includes(listing.status)) {
      throw new BadRequestException(
        listing.status === 'pending_review'
          ? 'This ad is waiting for approval by Suqly. It goes live once it is approved.'
          : listing.status === 'on_hold'
            ? 'This ad is on hold for review by Suqly. You can appeal from your dashboard.'
            : 'This ad cannot be published.',
      );
    }
    if (!listing.title || !listing.category || !listing.emirate) {
      throw new BadRequestException('Add a title, category and emirate before publishing.');
    }
    // Business sellers (and all job ads) need a trade licence on file; ads already live are not affected.
    await this.tradeLicence?.assertCanPost(listing.user ?? (await this.usersService.findById(userId)), listing.category);

    // A first-time ad waits for admin approval when that is switched on. Ads that were live
    // before (paused or expired, so they have publishedAt) go straight back live.
    if (!listing.publishedAt && (await this.settingsService?.moderation())?.approveNewAds) {
      listing.status = 'pending_review';
      const queued = await this.listingsRepository.save(listing);
      await this.moderationService.autoFlagListing(queued);
      await this.photoCheck?.flagIfCopied(queued.id, queued.userId);
      return queued;
    }

    listing.status = 'active';
    listing.publishedAt = new Date();
    listing.expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000); // 90 days

    const saved = await this.listingsRepository.save(listing);

    // Auto-check for moderation issues
    await this.moderationService.autoFlagListing(saved);
    await this.photoCheck?.flagIfCopied(saved.id, saved.userId);

    return saved;
  }

  async pause(id: number, userId: number): Promise<Listing> {
    const listing = await this.findById(id);

    if (listing.userId !== userId) {
      throw new ForbiddenException('Cannot pause other user\'s listing');
    }

    if (listing.status !== 'active') {
      throw new BadRequestException('Only active listings can be paused');
    }

    listing.status = 'paused';
    return this.listingsRepository.save(listing);
  }

  async resume(id: number, userId: number): Promise<Listing> {
    const listing = await this.findById(id);

    if (listing.userId !== userId) {
      throw new ForbiddenException('Cannot resume other user\'s listing');
    }

    if (listing.status !== 'paused') {
      throw new BadRequestException('Only paused listings can be resumed');
    }

    listing.status = 'active';
    return this.listingsRepository.save(listing);
  }

  // Atomic increment so concurrent views are never lost.
  async recordView(id: number): Promise<void> {
    if (!Number.isInteger(id) || id <= 0) return;
    await this.listingsRepository.increment({ id }, 'viewCount', 1);
    trafficBuffer.listingView(id);
  }

  // A seller marks an ad reserved once a buyer has agreed, and can release it if the deal falls through.
  async setReserved(id: number, userId: number, reserved: boolean): Promise<Listing> {
    const listing = await this.findById(id);
    if (listing.userId !== userId) throw new ForbiddenException("Cannot change another user's listing");
    const from = reserved ? 'active' : 'reserved';
    if (listing.status !== from) {
      throw new BadRequestException(reserved ? 'Only active listings can be reserved' : 'Only reserved listings can be released');
    }
    listing.status = reserved ? 'reserved' : 'active';
    return this.listingsRepository.save(listing);
  }

  // Free "bump": moves an active ad back to the top of the newest-first lists by resetting
  // publishedAt, at most once every BUMP_INTERVAL_DAYS (counted from publish or last bump).
  async bump(id: number, userId: number): Promise<Listing> {
    const listing = await this.findById(id);
    if (listing.userId !== userId) throw new ForbiddenException("Cannot bump another user's listing");
    if (listing.status !== 'active') throw new BadRequestException('Only active listings can be bumped');
    const { canBump, nextAt } = bumpAvailability(listing.publishedAt);
    if (!canBump) throw new BadRequestException(`You can bump this ad again on ${nextAt!.toISOString().slice(0, 10)}`);
    listing.publishedAt = new Date();
    return this.listingsRepository.save(listing);
  }

  async markSold(id: number, userId: number): Promise<Listing> {
    const listing = await this.findById(id);

    if (listing.userId !== userId) {
      throw new ForbiddenException('Cannot mark other user\'s listing as sold');
    }

    if (listing.status !== 'active' && listing.status !== 'paused' && listing.status !== 'reserved') {
      throw new BadRequestException('Only active, paused or reserved listings can be marked as sold');
    }

    listing.status = 'sold';
    return this.listingsRepository.save(listing);
  }

  // Images may only be attached by the listing's owner. userId is never part of a listing update,
  // so ownership cannot change between this check and the insert.
  private async assertListingOwner(listingId: number, userId: number): Promise<Listing> {
    const listing = await this.findById(listingId);
    if (!userId || listing.userId !== userId) {
      throw new ForbiddenException('Cannot add images to another user\'s listing');
    }
    return listing;
  }

  static isOwnUpload(url: string): boolean {
    return isOwnStoredUrl(url);
  }

  private static assertImageUrl(value: unknown, field: string, required: boolean): void {
    if (value === undefined || value === null || value === '') {
      if (required) throw new BadRequestException(`${field} is required`);
      return;
    }
    let parsed: URL;
    try {
      parsed = new URL(String(value));
    } catch {
      throw new BadRequestException(`${field} must be a valid URL`);
    }
    if (String(value).length > 2048 || !['http:', 'https:'].includes(parsed.protocol)) {
      throw new BadRequestException(`${field} must be an http(s) URL`);
    }
  }

  async addImage(
    listingId: number,
    userId: number,
    imageUrl: string,
    thumbnailUrl: string,
  ): Promise<ListingImage> {
    ListingsService.assertImageUrl(imageUrl, 'imageUrl', true);
    ListingsService.assertImageUrl(thumbnailUrl, 'thumbnailUrl', false);
    await this.assertListingOwner(listingId, userId);
    // Only photos uploaded to Suqly, so ads cannot hotlink or track through outside images.
    for (const u of [imageUrl, thumbnailUrl]) {
      if (u && !ListingsService.isOwnUpload(u)) throw new BadRequestException('Upload photos through Suqly.');
    }
    const count = await this.imagesRepository.count({ where: { listingId } });
    if (count >= LISTING_IMAGES_MAX) throw new BadRequestException(`An ad can have at most ${LISTING_IMAGES_MAX} photos.`);

    const image = this.imagesRepository.create({
      listingId,
      fullUrl: imageUrl,
      thumbnailUrl,
    });

    const saved = await this.imagesRepository.save(image);
    // Photos added to an ad that is already live are checked straight away; drafts at publish.
    const live = await this.listingsRepository.findOne({ where: { id: listingId }, select: ['id', 'status'] });
    if (live?.status === 'active') await this.photoCheck?.flagIfCopied(listingId, userId);
    return saved;
  }

  async addImageWithCompression(
    listingId: number,
    userId: number,
    imageBase64: string,
  ): Promise<ListingImage> {
    await this.assertListingOwner(listingId, userId);
    if ((await this.imagesRepository.count({ where: { listingId } })) >= LISTING_IMAGES_MAX) {
      throw new BadRequestException(`An ad can have at most ${LISTING_IMAGES_MAX} photos.`);
    }

    const buffer = Buffer.from(imageBase64, 'base64');
    const { thumbnail, full } = await this.imageCompressionService.compressImage(buffer);

    const thumbB64 = thumbnail.toString('base64');
    const fullB64 = full.toString('base64');

    const image = this.imagesRepository.create({
      listingId,
      fullUrl: `data:image/jpeg;base64,${fullB64}`,
      thumbnailUrl: `data:image/jpeg;base64,${thumbB64}`,
    });

    return this.imagesRepository.save(image);
  }

  private normalizeTitle(title: string): string {
    return title.toLowerCase().replace(/[^a-z0-9]+/g, '');
  }

  async checkForDuplicates(userId: number, title: string): Promise<{ isDuplicate: boolean; message?: string }> {
    const normalizedNewTitle = this.normalizeTitle(title);

    const sellerListings = await this.listingsRepository.find({
      where: { userId, status: 'active' },
      relations: ['images'],
    });

    for (const listing of sellerListings) {
      const normalizedExistingTitle = this.normalizeTitle(listing.title);
      if (normalizedNewTitle === normalizedExistingTitle) {
        return {
          isDuplicate: true,
          message: `Similar listing with title "${listing.title}" already exists`,
        };
      }
    }

    return { isDuplicate: false };
  }

  async duplicateListing(id: number, userId: number): Promise<Listing> {
    const listing = await this.findById(id);

    if (listing.userId !== userId) {
      throw new ForbiddenException('Can only duplicate own listings');
    }

    const newListing = this.listingsRepository.create({
      userId,
      category: listing.category,
      subcategory: listing.subcategory,
      title: `${listing.title} (Copy)`,
      description: listing.description,
      emirate: listing.emirate,
      community: listing.community,
      publicLocation: listing.publicLocation,
      price: listing.price,
      currency: listing.currency,
      status: 'draft',
      slug: this.generateSlug(`${listing.title} (Copy)`),
      latitude: listing.latitude,
      longitude: listing.longitude,
      addressGeo: listing.addressGeo,
    }) as unknown as Listing;

    const savedListing = await this.listingsRepository.save(newListing);

    if (listing.images && listing.images.length > 0) {
      const newImages = listing.images.map(img =>
        this.imagesRepository.create({
          listingId: savedListing.id,
          fullUrl: img.fullUrl,
          thumbnailUrl: img.thumbnailUrl,
        })
      );
      await this.imagesRepository.save(newImages);
    }

    return this.findById(savedListing.id);
  }

  private generateSlug(title: string): string {
    const baseSlug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const suffix = crypto.randomBytes(2).toString('hex');
    return `${baseSlug}-${suffix}`;
  }
}
