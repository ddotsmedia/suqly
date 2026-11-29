import { ListingsService } from '../listings/listings.service';
import { StorageService } from '../storage/storage.service';
import { Notification } from '../notifications/notification.entity';
import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, In, Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { Listing } from '../listings/listing.entity';
import { ModerationQueue } from '../moderation/moderation-queue.entity';
import { ModerationService } from '../moderation/moderation.service';
import { Review } from '../reviews/review.entity';
import { Message } from '../messages/message.entity';
import { AuditLog } from '../subscriptions/subscription.entity';

export const ASSIGNABLE_ROLES = ['buyer', 'seller', 'merchant', 'moderator', 'admin'] as const;
export const ADMIN_LISTING_STATUSES = ['active', 'paused', 'on_hold', 'expired', 'pending_review'] as const;

const DAY = 24 * 60 * 60 * 1000;

export function clampPage(page: unknown, limit: unknown, maxLimit = 100): { page: number; limit: number } {
  const p = Math.max(1, Math.floor(Number(page)) || 1);
  const l = Math.min(maxLimit, Math.max(1, Math.floor(Number(limit)) || 20));
  return { page: p, limit: l };
}

// Fills days with no rows so charts show a continuous 30-day line.
export function fillDays(rows: { day: string; count: string | number }[], days: number, end = new Date()): { day: string; count: number }[] {
  const byDay = new Map(rows.map((r) => [r.day, Number(r.count)]));
  const out: { day: string; count: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(end.getTime() - i * DAY).toISOString().slice(0, 10);
    out.push({ day, count: byDay.get(day) ?? 0 });
  }
  return out;
}

type Actor = { id: number; role: string };

// Staff need users' email and phone, which the entity hides from normal API responses
// (@Exclude). Converting to plain JSON here keeps them for this admin-only API. The
// queries below never select password or token columns.
function plain<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

// Admin panel data. Every change an admin makes is written to audit_logs.
@Injectable()
export class AdminPanelService {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Listing) private listings: Repository<Listing>,
    @InjectRepository(ModerationQueue) private reports: Repository<ModerationQueue>,
    @InjectRepository(Review) private reviews: Repository<Review>,
    @InjectRepository(Message) private messages: Repository<Message>,
    @InjectRepository(AuditLog) private audit: Repository<AuditLog>,
    private moderation: ModerationService,
    private listingsService: ListingsService,
    private storage: StorageService,
    @InjectRepository(Notification) private notifications: Repository<Notification>,
  ) {}

  private async log(actor: Actor, action: string, tableName: string, recordId: number, oldValues: unknown, newValues: unknown) {
    await this.audit.save(this.audit.create({ userId: actor.id, action, tableName, recordId, oldValues, newValues }));
  }

  private async daily(repo: Repository<any>, alias: string, since: Date, days: number) {
    const rows = await repo
      .createQueryBuilder(alias)
      .select(`to_char(date_trunc('day', ${alias}.createdAt), 'YYYY-MM-DD')`, 'day')
      .addSelect('COUNT(*)', 'count')
      .where(`${alias}.createdAt >= :since`, { since })
      .groupBy('day')
      .getRawMany();
    return fillDays(rows, days);
  }

  async overview() {
    const now = Date.now();
    const d7 = new Date(now - 7 * DAY);
    const d30 = new Date(now - 30 * DAY);
    const [
      users, users7, users30, listings, listings7, pendingReports, reviews, messages7,
      signups, newListings, newMessages, byStatus, byCategory, byEmirate, recentUsers, recentListings,
    ] = await Promise.all([
      this.users.count(),
      this.users.createQueryBuilder('u').where('u.createdAt >= :d', { d: d7 }).getCount(),
      this.users.createQueryBuilder('u').where('u.createdAt >= :d', { d: d30 }).getCount(),
      this.listings.count(),
      this.listings.createQueryBuilder('l').where('l.createdAt >= :d', { d: d7 }).getCount(),
      this.reports.count({ where: { status: 'pending' } }),
      this.reviews.count(),
      this.messages.createQueryBuilder('m').where('m.createdAt >= :d', { d: d7 }).getCount(),
      this.daily(this.users, 'u', d30, 30),
      this.daily(this.listings, 'l', d30, 30),
      this.daily(this.messages, 'm', d30, 30),
      this.listings.createQueryBuilder('l').select('l.status', 'key').addSelect('COUNT(*)', 'count').groupBy('l.status').getRawMany(),
      this.listings.createQueryBuilder('l').select('l.category', 'key').addSelect('COUNT(*)', 'count').where("l.status IN ('active','reserved')").groupBy('l.category').getRawMany(),
      this.listings.createQueryBuilder('l').select('l.emirate', 'key').addSelect('COUNT(*)', 'count').where("l.status IN ('active','reserved')").groupBy('l.emirate').getRawMany(),
      this.users.find({ order: { createdAt: 'DESC' }, take: 6, select: ['id', 'displayName', 'email', 'role', 'createdAt'] }),
      this.listings.find({ order: { createdAt: 'DESC' }, take: 6, select: ['id', 'title', 'status', 'category', 'price', 'currency', 'createdAt', 'userId'] }),
    ]);
    const counts = (rows: { key: string; count: string }[]) =>
      rows.map((r) => ({ key: r.key ?? 'unknown', count: Number(r.count) })).sort((a, b) => b.count - a.count);
    return plain({
      kpis: { users, users7, users30, listings, listings7, pendingReports, reviews, messages7 },
      series: signups.map((s, i) => ({ day: s.day, signups: s.count, listings: newListings[i].count, messages: newMessages[i].count })),
      byStatus: counts(byStatus),
      byCategory: counts(byCategory),
      byEmirate: counts(byEmirate),
      recentUsers,
      recentListings,
    });
  }

  async listUsers(q: { q?: string; role?: string; page?: unknown; limit?: unknown; sort?: string; deleted?: string; suspended?: string }) {
    const { page, limit } = clampPage(q.page, q.limit);
    const qb = this.users
      .createQueryBuilder('u')
      .select(['u.id', 'u.username', 'u.displayName', 'u.email', 'u.phone', 'u.role', 'u.emailVerified', 'u.phoneVerified', 'u.createdAt', 'u.suspendedAt'])
      .loadRelationCountAndMap('u.listingCount', 'u.listings');
    const term = q.q?.trim();
    if (term) {
      qb.andWhere(new Brackets((w) => {
        w.where('u.email ILIKE :t', { t: `%${term}%` })
          .orWhere('u.displayName ILIKE :t', { t: `%${term}%` })
          .orWhere('u.phone ILIKE :t', { t: `%${term.replace(/\s/g, '')}%` });
        if (/^\d{1,9}$/.test(term)) w.orWhere('u.id = :id', { id: Number(term) });
      }));
    }
    if (q.role && ASSIGNABLE_ROLES.includes(q.role as any)) qb.andWhere('u.role = :role', { role: q.role });
    // Deleted (anonymised) accounts are hidden unless asked for.
    if (q.suspended === 'only') qb.andWhere('u.suspendedAt IS NOT NULL');
    if (q.deleted === 'only') qb.andWhere("u.username LIKE 'deleted-%'");
    else if (q.deleted !== 'include') qb.andWhere("u.username NOT LIKE 'deleted-%'");
    qb.orderBy('u.createdAt', q.sort === 'oldest' ? 'ASC' : 'DESC').skip((page - 1) * limit).take(limit);
    const [data, total] = await qb.getManyAndCount();
    return { data: plain(data), total, page, limit, pages: Math.ceil(total / limit) };
  }

  async userDetail(id: number) {
    const user = await this.users.findOne({
      where: { id },
      select: ['id', 'username', 'displayName', 'email', 'phone', 'role', 'emailVerified', 'phoneVerified', 'idVerified', 'profileVerified', 'sellerBio', 'createdAt', 'suspendedAt', 'suspensionReason'],
    });
    if (!user) throw new NotFoundException('User not found');
    const [listings, listingCount, reportsAgainst, reviewsReceived, reviewsGiven, messagesSent] = await Promise.all([
      this.listings.find({ where: { userId: id }, order: { createdAt: 'DESC' }, take: 20, select: ['id', 'title', 'status', 'category', 'price', 'currency', 'createdAt', 'viewCount'] }),
      this.listings.count({ where: { userId: id } }),
      this.reports.createQueryBuilder('r').innerJoin('r.listing', 'l').where('l.userId = :id', { id }).getCount(),
      this.reviews.count({ where: { sellerId: id } }),
      this.reviews.count({ where: { reviewerId: id } }),
      this.messages.count({ where: { senderId: id } }),
    ]);
    const byStatus = await this.listings.createQueryBuilder('l').select('l.status', 'status').addSelect('COUNT(*)', 'count').where('l.userId = :id', { id }).groupBy('l.status').getRawMany();
    const n = (st: string[]) => byStatus.filter((r) => st.includes(r.status)).reduce((s, r) => s + Number(r.count), 0);
    const deleted = user.username.startsWith('deleted-');
    return plain({ user: { ...plain(user), deleted }, listings, stats: { listingCount, reportsAgainst, reviewsReceived, reviewsGiven, messagesSent, liveAds: n(['active', 'reserved', 'pending_review']), heldAds: n(['on_hold']) } });
  }

  async setRole(actor: Actor, id: number, role: string) {
    if (actor.role !== 'admin') throw new ForbiddenException('Only admins can change roles');
    if (!ASSIGNABLE_ROLES.includes(role as any)) throw new BadRequestException(`Role must be one of: ${ASSIGNABLE_ROLES.join(', ')}`);
    if (actor.id === id) throw new BadRequestException('You cannot change your own role');
    const user = await this.users.findOne({ where: { id }, select: ['id', 'role', 'email'] });
    if (!user) throw new NotFoundException('User not found');
    if (user.role === role) return { id, role };
    await this.users.update({ id }, { role });
    await this.log(actor, 'user.role', 'users', id, { role: user.role }, { role });
    return { id, role };
  }

  async listListings(q: { q?: string; status?: string; category?: string; emirate?: string; userId?: unknown; page?: unknown; limit?: unknown; sort?: string }) {
    const { page, limit } = clampPage(q.page, q.limit);
    const qb = this.listings
      .createQueryBuilder('l')
      .leftJoin('l.user', 'u')
      .select(['l.id', 'l.title', 'l.status', 'l.category', 'l.emirate', 'l.price', 'l.currency', 'l.viewCount', 'l.createdAt', 'l.publishedAt', 'l.userId', 'u.id', 'u.displayName', 'u.email']);
    const term = q.q?.trim();
    if (term) {
      qb.andWhere(new Brackets((w) => {
        w.where('l.title ILIKE :t', { t: `%${term}%` });
        if (/^\d{1,9}$/.test(term)) w.orWhere('l.id = :id', { id: Number(term) });
      }));
    }
    if (q.status) qb.andWhere('l.status = :status', { status: q.status });
    if (q.category) qb.andWhere('l.category = :category', { category: q.category });
    if (q.emirate) qb.andWhere('l.emirate = :emirate', { emirate: q.emirate });
    const uid = Number(q.userId);
    if (Number.isInteger(uid) && uid > 0) qb.andWhere('l.userId = :uid', { uid });
    const sorts: Record<string, [string, 'ASC' | 'DESC']> = {
      newest: ['l.createdAt', 'DESC'], oldest: ['l.createdAt', 'ASC'], views: ['l.viewCount', 'DESC'], price: ['l.price', 'DESC'],
    };
    const [col, dir] = sorts[q.sort ?? 'newest'] ?? sorts.newest;
    qb.orderBy(col, dir, 'NULLS LAST').skip((page - 1) * limit).take(limit);
    const [data, total] = await qb.getManyAndCount();
    return { data: plain(data), total, page, limit, pages: Math.ceil(total / limit) };
  }

  async setListingStatus(actor: Actor, id: number, status: string, reason?: string) {
    if (!ADMIN_LISTING_STATUSES.includes(status as any)) {
      throw new BadRequestException(`Status must be one of: ${ADMIN_LISTING_STATUSES.join(', ')}`);
    }
    const listing = await this.listings.findOne({ where: { id }, select: ['id', 'status', 'publishedAt'] });
    if (!listing) throw new NotFoundException('Listing not found');
    const patch: Partial<Listing> = { status };
    if (status === 'active' && !listing.publishedAt) patch.publishedAt = new Date();
    await this.listings.update({ id }, patch);
    await this.log(actor, 'listing.status', 'listings', id, { status: listing.status }, { status, reason: reason?.slice(0, 300) || null });
    return { id, status };
  }

  async listReports(q: { status?: string; source?: string; page?: unknown; limit?: unknown }) {
    const { page, limit } = clampPage(q.page, q.limit);
    const status = ['pending', 'approved', 'rejected'].includes(q.status ?? '') ? q.status! : 'pending';
    const qb = this.reports
      .createQueryBuilder('r')
      .leftJoin('r.listing', 'l')
      .leftJoin('l.user', 'owner')
      .leftJoin('r.flaggedByUser', 'by')
      .select([
        'r.id', 'r.listingId', 'r.reason', 'r.status', 'r.flaggedAt', 'r.reviewedAt', 'r.rejectionReason', 'r.appealStatus',
        'l.id', 'l.title', 'l.status', 'l.price', 'l.currency', 'l.category',
        'owner.id', 'owner.displayName', 'owner.email', 'by.id', 'by.displayName', 'by.email', 'by.phone',
      ])
      .where('r.status = :status', { status });
    // source=user: reported by a signed-in person; source=auto: raised by the automatic price/keyword check.
    if (q.source === 'user') qb.andWhere('r.flaggedByUserId IS NOT NULL');
    if (q.source === 'auto') qb.andWhere('r.flaggedByUserId IS NULL');
    const [data, total] = await qb
      .orderBy('r.flaggedAt', status === 'pending' ? 'ASC' : 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return { data: plain(data), total, page, limit, pages: Math.ceil(total / limit) };
  }

  // keep → listing stays live; remove → listing put on hold (the owner can appeal).
  async resolveReport(actor: Actor, id: number, action: string, reason?: string) {
    if (action !== 'keep' && action !== 'remove') throw new BadRequestException("action must be 'keep' or 'remove'");
    const report = await this.reports.findOne({ where: { id }, select: ['id', 'status', 'listingId'] });
    if (!report) throw new NotFoundException('Report not found');
    if (report.status !== 'pending') throw new BadRequestException('This report has already been handled');
    if (action === 'keep') await this.moderation.approveFlag(id, actor.id);
    else await this.moderation.rejectFlag(id, actor.id, (reason ?? '').slice(0, 500));
    await this.log(actor, `report.${action}`, 'moderation_queue', id, { status: 'pending' }, { action, listingId: report.listingId, reason: reason?.slice(0, 300) || null });
    return { id, action };
  }

  // Permanently delete a reported ad (admins only). Its reports, photos, messages and saves go
  // with it; the owner is told why and the audit log keeps what was deleted.
  async deleteReportedAd(actor: Actor, reportId: number, reason?: string) {
    if (actor.role !== 'admin') throw new ForbiddenException('Only admins can delete ads');
    const why = (reason ?? '').trim().slice(0, 300);
    if (why.length < 3) throw new BadRequestException('Give a reason (shown to the seller).');
    const report = await this.reports.findOne({ where: { id: reportId }, select: ['id', 'listingId', 'reason'] });
    if (!report) throw new NotFoundException('Report not found');
    const listing = await this.listings.findOne({ where: { id: report.listingId }, select: ['id', 'title', 'userId', 'status', 'category', 'price'] });
    if (!listing) throw new NotFoundException('This ad was already deleted');
    const photos = await this.listingsService.delete(listing.id, actor.id, { asAdmin: true });
    void Promise.all(photos.map((url) => this.storage.remove(url)));
    await this.notifications.save(
      this.notifications.create({ userId: listing.userId, title: 'Your ad was removed', body: `Your ad "${listing.title}" was removed by Suqly. Reason: ${why}`, topic: 'announcement' }),
    );
    await this.log(actor, 'listing.delete', 'listings', listing.id, { title: listing.title, userId: listing.userId, status: listing.status, category: listing.category, price: listing.price, report: report.reason }, { deleted: true, reason: why });
    return { listingId: listing.id, deleted: true };
  }

  async resolveReports(actor: Actor, ids: unknown, action: string, reason?: string) {
    const list = Array.isArray(ids) ? [...new Set(ids.map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 100) : [];
    if (!list.length) throw new BadRequestException('ids must be a list of report ids');
    const done: number[] = [];
    const failed: { id: number; error: string }[] = [];
    for (const id of list) {
      try {
        await this.resolveReport(actor, id, action, reason);
        done.push(id);
      } catch (e) {
        failed.push({ id, error: (e as Error).message });
      }
    }
    return { done, failed };
  }

  async listReviews(q: { page?: unknown; limit?: unknown; maxRating?: unknown }) {
    const { page, limit } = clampPage(q.page, q.limit);
    const qb = this.reviews
      .createQueryBuilder('rv')
      .leftJoin('rv.reviewer', 'by')
      .leftJoin('rv.seller', 'seller')
      .leftJoin('rv.listing', 'l')
      .select(['rv.id', 'rv.rating', 'rv.comment', 'rv.createdAt', 'rv.listingId', 'by.id', 'by.displayName', 'seller.id', 'seller.displayName', 'l.id', 'l.title'])
      .orderBy('rv.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);
    const max = Number(q.maxRating);
    if (Number.isInteger(max) && max >= 1 && max <= 5) qb.where('rv.rating <= :max', { max });
    const [data, total] = await qb.getManyAndCount();
    return { data: plain(data), total, page, limit, pages: Math.ceil(total / limit) };
  }

  async deleteReview(actor: Actor, id: number) {
    const review = await this.reviews.findOne({ where: { id } });
    if (!review) throw new NotFoundException('Review not found');
    await this.reviews.delete({ id });
    await this.log(actor, 'review.delete', 'reviews', id, { rating: review.rating, comment: review.comment, reviewerId: review.reviewerId, sellerId: review.sellerId }, null);
    return { id };
  }

  async auditLog(q: { page?: unknown; limit?: unknown; action?: string }) {
    const { page, limit } = clampPage(q.page, q.limit);
    const where = q.action ? { action: q.action } : {};
    const [rows, total] = await this.audit.findAndCount({ where, order: { timestamp: 'DESC' }, skip: (page - 1) * limit, take: limit });
    const actorIds = [...new Set(rows.map((r) => Number(r.userId)).filter(Boolean))];
    const actors = actorIds.length ? await this.users.find({ where: { id: In(actorIds) }, select: ['id', 'displayName', 'email'] }) : [];
    const byId = new Map(actors.map((a) => [a.id, a]));
    const data = rows.map((r) => ({ ...r, actor: byId.get(Number(r.userId)) ?? null }));
    return { data: plain(data), total, page, limit, pages: Math.ceil(total / limit) };
  }

  async system() {
    let database = 'connected';
    try {
      await this.users.query('SELECT 1');
    } catch {
      database = 'error';
    }
    const set = (k: string) => !!process.env[k];
    return {
      database,
      uptimeSeconds: Math.round(process.uptime()),
      node: process.version,
      environment: process.env.NODE_ENV || 'development',
      memoryMb: Math.round(process.memoryUsage().rss / 1024 / 1024),
      integrations: {
        email: set('SENDGRID_API_KEY'),
        sms: set('TWILIO_ACCOUNT_SID') && set('TWILIO_AUTH_TOKEN'),
        webPush: set('VAPID_PUBLIC_KEY') && set('VAPID_PRIVATE_KEY'),
        payments: set('STRIPE_SECRET_KEY'),
        errorTracking: set('SENTRY_DSN'),
      },
    };
  }
}
