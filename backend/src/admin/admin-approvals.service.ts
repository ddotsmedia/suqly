import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Listing } from '../listings/listing.entity';
import { ListingImage } from '../listings/listing-image.entity';
import { ModerationQueue } from '../moderation/moderation-queue.entity';
import { Notification } from '../notifications/notification.entity';
import { AuditLog } from '../subscriptions/subscription.entity';
import { clampPage } from './admin-panel.service';
import { ListingsService } from '../listings/listings.service';
import { StorageService } from '../storage/storage.service';

type Actor = { id: number; role: string };
const AD_LIFETIME_MS = 90 * 24 * 60 * 60 * 1000;
export const MAX_BULK_APPROVE = 50;

// The queue of new ads waiting for approval (status pending_review), newest first.
// Approving puts the ad live; rejecting returns it to the seller's drafts with the reason.
@Injectable()
export class AdminApprovalsService {
  constructor(
    @InjectRepository(Listing) private listings: Repository<Listing>,
    @InjectRepository(ListingImage) private images: Repository<ListingImage>,
    @InjectRepository(ModerationQueue) private reports: Repository<ModerationQueue>,
    @InjectRepository(Notification) private notifications: Repository<Notification>,
    @InjectRepository(AuditLog) private audit: Repository<AuditLog>,
    private listingsService: ListingsService,
    private storage: StorageService,
  ) {}

  private log(actor: Actor, action: string, id: number, oldValues: unknown, newValues: unknown) {
    return this.audit.save(this.audit.create({ userId: actor.id, action, tableName: 'listings', recordId: id, oldValues, newValues }));
  }

  private notify(userId: number, title: string, body: string) {
    return this.notifications.save(this.notifications.create({ userId, title, body, topic: 'listing' }));
  }

  count(): Promise<number> {
    return this.listings.count({ where: { status: 'pending_review' } });
  }

  async queue(q: { page?: unknown; limit?: unknown }) {
    const { page, limit } = clampPage(q.page, q.limit, 50);
    const [rows, total] = await this.listings
      .createQueryBuilder('l')
      .leftJoin('l.user', 'u')
      .select([
        'l.id', 'l.title', 'l.description', 'l.category', 'l.subcategory', 'l.emirate', 'l.community', 'l.price', 'l.currency', 'l.condition', 'l.createdAt', 'l.updatedAt', 'l.userId', 'l.videoUrl',
        'u.id', 'u.displayName', 'u.email', 'u.createdAt',
      ])
      .where('l.status = :s', { s: 'pending_review' })
      .orderBy('l.updatedAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    const ids = rows.map((r) => r.id);
    const sellerIds = [...new Set(rows.map((r) => r.userId))];
    const [photos, flags, liveAds] = await Promise.all([
      ids.length ? this.images.find({ where: { listingId: In(ids) }, select: ['id', 'listingId', 'thumbnailUrl', 'fullUrl'], order: { id: 'ASC' } }) : [],
      ids.length ? this.reports.find({ where: { listingId: In(ids), status: 'pending' }, select: ['id', 'listingId', 'reason'] }) : [],
      sellerIds.length
        ? this.listings.createQueryBuilder('l').select('l.userId', 'userId').addSelect('COUNT(*)', 'n')
            .where('l.userId IN (:...sellerIds)', { sellerIds }).andWhere('l.publishedAt IS NOT NULL').groupBy('l.userId').getRawMany()
        : [],
    ]);
    const approvedBefore = new Map(liveAds.map((r: any) => [Number(r.userId), Number(r.n)]));

    const data = rows.map((l) => ({
      id: l.id, title: l.title, description: (l.description ?? '').slice(0, 600), category: l.category, subcategory: l.subcategory,
      emirate: l.emirate, community: l.community, price: l.price, currency: l.currency, condition: l.condition,
      submittedAt: l.updatedAt ?? l.createdAt, hasVideo: !!l.videoUrl,
      photos: photos.filter((p) => p.listingId === l.id).slice(0, 6).map((p) => ({ thumb: p.thumbnailUrl, full: p.fullUrl })),
      photoCount: photos.filter((p) => p.listingId === l.id).length,
      flags: flags.filter((f) => f.listingId === l.id).map((f) => f.reason).filter(Boolean),
      seller: l.user
        ? { id: l.user.id, name: l.user.displayName, email: l.user.email, joinedAt: l.user.createdAt, approvedAds: approvedBefore.get(l.user.id) ?? 0 }
        : null,
    }));
    // The admin API needs seller emails, which the entity hides from normal responses.
    return { data: JSON.parse(JSON.stringify(data)), total, page, limit, pages: Math.ceil(total / limit) };
  }

  async approve(actor: Actor, id: number) {
    const ad = await this.listings.findOne({ where: { id }, select: ['id', 'userId', 'title', 'status'] });
    if (!ad) throw new NotFoundException('Listing not found');
    if (ad.status !== 'pending_review') throw new BadRequestException('This ad is not waiting for approval');
    const now = new Date();
    // Conditional update, so two staff approving at once cannot both act on it.
    const res = await this.listings.update({ id, status: 'pending_review' }, { status: 'active', publishedAt: now, expiresAt: new Date(now.getTime() + AD_LIFETIME_MS) });
    if (!res.affected) throw new BadRequestException('This ad is not waiting for approval');
    await this.log(actor, 'listing.approve', id, { status: 'pending_review' }, { status: 'active' });
    await this.notify(ad.userId, 'Your ad is live', `"${ad.title}" was approved and is now live on Suqly.`);
    return { id, status: 'active' };
  }

  async approveMany(actor: Actor, ids: unknown) {
    const list = Array.isArray(ids) ? [...new Set(ids.map(Number).filter((n) => Number.isInteger(n) && n > 0))] : [];
    if (!list.length) throw new BadRequestException('Choose at least one ad');
    if (list.length > MAX_BULK_APPROVE) throw new BadRequestException(`Approve at most ${MAX_BULK_APPROVE} ads at a time`);
    const done: number[] = [];
    const failed: { id: number; error: string }[] = [];
    for (const id of list) {
      try {
        await this.approve(actor, id);
        done.push(id);
      } catch (e) {
        failed.push({ id, error: (e as Error).message });
      }
    }
    return { done, failed };
  }

  /** Permanently deletes a waiting ad. Admins only; the reason is optional. */
  async remove(actor: Actor, id: number, reason?: unknown) {
    if (actor.role !== 'admin') throw new ForbiddenException('Only admins can delete ads');
    const why = typeof reason === 'string' ? reason.trim().slice(0, 500) : '';
    const ad = await this.listings.findOne({ where: { id }, select: ['id', 'userId', 'title', 'status', 'category', 'price'] });
    if (!ad) throw new NotFoundException('Listing not found');
    if (ad.status !== 'pending_review') throw new BadRequestException('This ad is not waiting for approval');
    const photos = await this.listingsService.delete(id, actor.id, { asAdmin: true });
    void Promise.all(photos.map((url) => this.storage.remove(url)));
    await this.log(actor, 'listing.delete', id, { title: ad.title, userId: ad.userId, status: ad.status, category: ad.category, price: ad.price }, { deleted: true, reason: why || null });
    await this.notify(ad.userId, 'Your ad was removed', `Your ad "${ad.title}" was removed by Suqly.${why ? ` Reason: ${why}` : ''}`);
    return { id, deleted: true };
  }

  async reject(actor: Actor, id: number, reason: unknown) {
    const text = typeof reason === 'string' ? reason.trim().slice(0, 500) : '';
    if (!text) throw new BadRequestException('Give the seller a reason, so they can fix the ad');
    const ad = await this.listings.findOne({ where: { id }, select: ['id', 'userId', 'title', 'status'] });
    if (!ad) throw new NotFoundException('Listing not found');
    const res = await this.listings.update({ id, status: 'pending_review' }, { status: 'draft' });
    if (!res.affected) throw new BadRequestException('This ad is not waiting for approval');
    await this.log(actor, 'listing.reject', id, { status: 'pending_review' }, { status: 'draft', reason: text });
    await this.notify(
      ad.userId,
      'Your ad needs changes',
      `"${ad.title}" was not approved. Reason: ${text} Edit the ad from My ads and post it again to send it for approval.`,
    );
    return { id, status: 'draft' };
  }
}
