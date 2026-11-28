import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Listing } from '../listings/listing.entity';
import { FeaturedListing } from '../listings/featured-listing.entity';
import { ModerationQueue } from '../moderation/moderation-queue.entity';
import { ModerationService } from '../moderation/moderation.service';
import { Notification } from '../notifications/notification.entity';
import { Transaction } from '../payments/transaction.entity';
import { AuditLog } from '../subscriptions/subscription.entity';
import { DELETED_USERNAME_PREFIX } from '../users/account.service';
import { ADMIN_LISTING_STATUSES, clampPage } from './admin-panel.service';

type Actor = { id: number; role: string };

export const AUDIENCES = ['all', 'sellers', 'buyers', 'user'] as const;
export type Audience = (typeof AUDIENCES)[number];
export const APPEAL_STATUSES = ['pending', 'upheld', 'overturned'] as const;
export const PAYMENT_STATUSES = ['pending', 'completed', 'failed', 'refunded'] as const;
const DAY = 24 * 60 * 60 * 1000;
const MAX_BULK = 100;

function requireAdmin(actor: Actor) {
  if (actor.role !== 'admin') throw new ForbiddenException('Only admins can do this');
}

function plain<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

// Which users an announcement goes to. Deleted accounts never receive one.
export function audienceSql(audience: Audience): string {
  const base = `u.username NOT LIKE '${DELETED_USERNAME_PREFIX}%'`;
  if (audience === 'sellers') return `${base} AND EXISTS (SELECT 1 FROM listings l WHERE l."userId" = u.id AND l.status IN ('active','reserved'))`;
  if (audience === 'buyers') return `${base} AND NOT EXISTS (SELECT 1 FROM listings l WHERE l."userId" = u.id)`;
  return base;
}

// Admin tools: appeals, featured ads, announcements, payments and bulk changes. Every write is audited.
const USER_REPORTED = 'user.reported';
const USER_REPORTS_REVIEWED = 'user.reports.reviewed';
const OPEN_USER_REPORT = `WHERE r.action = '${USER_REPORTED}' AND r.timestamp > coalesce((
  SELECT max(v.timestamp) FROM audit_logs v WHERE v.action = '${USER_REPORTS_REVIEWED}' AND v."recordId" = r."recordId"), 'epoch')`;

@Injectable()
export class AdminToolsService {
  constructor(
    @InjectRepository(Listing) private listings: Repository<Listing>,
    @InjectRepository(FeaturedListing) private featured: Repository<FeaturedListing>,
    @InjectRepository(ModerationQueue) private reports: Repository<ModerationQueue>,
    @InjectRepository(Notification) private notifications: Repository<Notification>,
    @InjectRepository(Transaction) private transactions: Repository<Transaction>,
    @InjectRepository(AuditLog) private audit: Repository<AuditLog>,
    private moderation: ModerationService,
  ) {}

  private async log(actor: Actor, action: string, tableName: string, recordId: number, oldValues: unknown, newValues: unknown) {
    await this.audit.save(this.audit.create({ userId: actor.id, action, tableName, recordId, oldValues, newValues }));
  }

  async counts() {
    const [pendingReports, pendingAppeals, userReports, pendingApprovals] = await Promise.all([
      this.reports.count({ where: { status: 'pending' } }),
      this.reports.count({ where: { appealStatus: 'pending' } }),
      this.audit.query(`SELECT count(DISTINCT r."recordId") AS n FROM audit_logs r ${OPEN_USER_REPORT}`),
      this.listings.count({ where: { status: 'pending_review' } }),
    ]);
    return { pendingReports, pendingAppeals, userReports: Number(userReports[0]?.n ?? 0), pendingApprovals };
  }

  // User reports (from chat) ----------------------------------------------
  // Open = filed after the last time staff marked that person's reports reviewed.

  async listUserReports(q: { status?: string }) {
    const open = q.status !== 'all';
    const rows: Record<string, unknown>[] = await this.audit.query(
      `SELECT r.id, r."recordId" AS "userId", r."userId" AS "reporterId", r."newValues" AS info, r.timestamp,
              u.display_name AS name, u.username, u.role,
              rep.display_name AS "reporterName"
         FROM audit_logs r
         LEFT JOIN users u ON u.id = r."recordId"
         LEFT JOIN users rep ON rep.id = r."userId"
         ${open ? OPEN_USER_REPORT : `WHERE r.action = '${USER_REPORTED}'`}
        ORDER BY r.timestamp DESC
        LIMIT 500`,
    );
    const people = new Map<number, { userId: number; name: string; username: string; role: string; count: number; reporters: Set<number>; lastAt: string; reasons: Record<string, number>; reports: unknown[] }>();
    for (const r of rows) {
      const id = Number(r.userId);
      const info = (r.info ?? {}) as { reason?: string; details?: string | null; listingId?: number | null };
      const p = people.get(id) ?? { userId: id, name: String(r.name || r.username || `User #${id}`), username: String(r.username ?? ''), role: String(r.role ?? ''), count: 0, reporters: new Set<number>(), lastAt: String(r.timestamp), reasons: {}, reports: [] };
      p.count++;
      p.reporters.add(Number(r.reporterId));
      p.reasons[info.reason ?? 'other'] = (p.reasons[info.reason ?? 'other'] ?? 0) + 1;
      if (p.reports.length < 10) {
        p.reports.push({ id: Number(r.id), reporterId: Number(r.reporterId), reporterName: String(r.reporterName || `User #${r.reporterId}`), reason: info.reason ?? 'other', details: info.details ?? null, listingId: info.listingId ?? null, at: r.timestamp });
      }
      people.set(id, p);
    }
    const data = [...people.values()]
      .map(({ reporters, ...p }) => ({ ...p, reporters: reporters.size }))
      .sort((a, b) => b.reporters - a.reporters || +new Date(b.lastAt) - +new Date(a.lastAt));
    return { data, total: data.length };
  }

  async reviewUserReports(actor: Actor, userId: number, note?: unknown) {
    await this.log(actor, USER_REPORTS_REVIEWED, 'users', userId, null, { note: typeof note === 'string' ? note.slice(0, 500) : null });
    return { reviewed: true };
  }

  // Appeals ---------------------------------------------------------------

  async listAppeals(q: { status?: string; page?: unknown; limit?: unknown }) {
    const { page, limit } = clampPage(q.page, q.limit);
    const status = APPEAL_STATUSES.includes(q.status as any) ? q.status! : 'pending';
    const [data, total] = await this.reports
      .createQueryBuilder('r')
      .leftJoin('r.listing', 'l')
      .leftJoin('l.user', 'owner')
      .select([
        'r.id', 'r.listingId', 'r.reason', 'r.status', 'r.flaggedAt', 'r.reviewedAt', 'r.rejectionReason',
        'r.appealStatus', 'r.appealReason', 'r.appealAt', 'r.appealDecisionNote', 'r.appealDecidedAt',
        'l.id', 'l.title', 'l.status', 'l.price', 'l.currency', 'l.category',
        'owner.id', 'owner.displayName', 'owner.email',
      ])
      .where('r.appealStatus = :status', { status })
      .orderBy('r.appealAt', status === 'pending' ? 'ASC' : 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return { data: plain(data), total, page, limit, pages: Math.ceil(total / limit) };
  }

  async decideAppeal(actor: Actor, id: number, decision: unknown, note: unknown) {
    if (decision !== 'upheld' && decision !== 'overturned') throw new BadRequestException("Decision must be 'upheld' or 'overturned'");
    const text = typeof note === 'string' ? note.trim().slice(0, 500) : '';
    if (decision === 'upheld' && text.length < 5) throw new BadRequestException('Tell the seller why the decision stands (at least 5 characters).');
    const flag = await this.moderation.resolveAppeal(id, actor.id, decision, text);
    await this.log(actor, `appeal.${decision}`, 'moderation_queue', id, { appealStatus: 'pending' }, { appealStatus: decision, note: text || null });
    return { id: flag.id, appealStatus: flag.appealStatus };
  }

  // Featured ads ------------------------------------------------------------

  async listFeatured(q: { state?: string; page?: unknown; limit?: unknown }) {
    const { page, limit } = clampPage(q.page, q.limit);
    const qb = this.featured
      .createQueryBuilder('f')
      .leftJoin('f.listing', 'l')
      .leftJoin('l.user', 'owner')
      .select([
        'f.id', 'f.listingId', 'f.featuredByAdmin', 'f.featuredAt', 'f.expiresAt', 'f.priceTier', 'f.pricePaid', 'f.priceCurrency', 'f.isActive',
        'l.id', 'l.title', 'l.status', 'l.price', 'l.currency', 'l.category', 'l.viewCount',
        'owner.id', 'owner.displayName', 'owner.email',
      ]);
    const now = new Date();
    if (q.state === 'ended') qb.where('(f.isActive = false OR f.expiresAt <= :now)', { now });
    else if (q.state !== 'all') qb.where('f.isActive = true AND f.expiresAt > :now', { now });
    qb.orderBy('f.expiresAt', 'DESC').skip((page - 1) * limit).take(limit);
    const [data, total] = await qb.getManyAndCount();
    return { data: plain(data), total, page, limit, pages: Math.ceil(total / limit) };
  }

  async feature(actor: Actor, listingId: number, daysRaw: unknown) {
    const days = Math.floor(Number(daysRaw));
    if (!(days >= 1 && days <= 90)) throw new BadRequestException('Feature for 1 to 90 days.');
    const listing = await this.listings.findOne({ where: { id: listingId }, select: ['id', 'title', 'status', 'userId'] });
    if (!listing) throw new NotFoundException('Listing not found');
    if (!['active', 'reserved'].includes(listing.status)) throw new BadRequestException('Only live ads can be featured.');
    const now = new Date();
    const expiresAt = new Date(now.getTime() + days * DAY);
    // listingId is unique, so an ad featured before is updated rather than inserted again.
    const existing = await this.featured.findOne({ where: { listingId } });
    const before = existing ? { isActive: existing.isActive, expiresAt: existing.expiresAt } : null;
    await this.featured.save(
      existing
        ? Object.assign(existing, { isActive: true, featuredByAdmin: true, featuredAt: now, expiresAt })
        : this.featured.create({ listingId, isActive: true, featuredByAdmin: true, featuredAt: now, expiresAt, priceTier: 'free', pricePaid: 0 }),
    );
    await this.notifications.save(this.notifications.create({
      userId: listing.userId,
      title: 'Your ad is featured',
      body: `"${listing.title}" is featured on Suqly for ${days} day${days === 1 ? '' : 's'}. /listings/${listing.id}`,
      topic: 'featured',
    }));
    await this.log(actor, 'listing.feature', 'listings', listingId, before, { days, expiresAt });
    return { listingId, expiresAt };
  }

  async unfeature(actor: Actor, listingId: number) {
    const existing = await this.featured.findOne({ where: { listingId } });
    if (!existing || !existing.isActive) throw new NotFoundException('This ad is not featured');
    existing.isActive = false;
    await this.featured.save(existing);
    await this.log(actor, 'listing.unfeature', 'listings', listingId, { isActive: true, expiresAt: existing.expiresAt }, { isActive: false });
    return { listingId, isActive: false };
  }

  // Announcements -----------------------------------------------------------

  async audience() {
    const rows = await this.notifications.query(`
      SELECT
        (SELECT count(*) FROM users u WHERE ${audienceSql('all')}) AS "all",
        (SELECT count(*) FROM users u WHERE ${audienceSql('sellers')}) AS sellers,
        (SELECT count(*) FROM users u WHERE ${audienceSql('buyers')}) AS buyers`);
    return { all: Number(rows[0].all), sellers: Number(rows[0].sellers), buyers: Number(rows[0].buyers) };
  }

  async announce(actor: Actor, body: { audience?: unknown; email?: unknown; title?: unknown; message?: unknown }) {
    requireAdmin(actor);
    const audience = body?.audience as Audience;
    if (!AUDIENCES.includes(audience)) throw new BadRequestException(`Audience must be one of: ${AUDIENCES.join(', ')}`);
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (title.length < 3 || title.length > 120) throw new BadRequestException('Title must be 3 to 120 characters.');
    if (message.length < 5 || message.length > 1000) throw new BadRequestException('Message must be 5 to 1000 characters.');

    let sent: number;
    if (audience === 'user') {
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      if (!email) throw new BadRequestException('Enter the email of the user.');
      const rows = await this.notifications.query(
        `INSERT INTO notifications ("userId", title, body, topic, "isRead") SELECT u.id, $1, $2, 'announcement', false FROM users u WHERE lower(u.email) = $3 AND ${audienceSql('all')} RETURNING id`,
        [title, message, email],
      );
      if (!rows.length) throw new NotFoundException(`No account with email ${email}.`);
      sent = rows.length;
    } else {
      const rows = await this.notifications.query(
        `WITH ins AS (INSERT INTO notifications ("userId", title, body, topic, "isRead") SELECT u.id, $1, $2, 'announcement', false FROM users u WHERE ${audienceSql(audience)} RETURNING 1) SELECT count(*) AS count FROM ins`,
        [title, message],
      );
      sent = Number(rows[0].count);
    }
    await this.log(actor, 'announcement.send', 'notifications', 0, null, { audience, email: audience === 'user' ? body.email : undefined, title, message, sent });
    return { sent };
  }

  async announcements() {
    const rows = await this.audit.find({ where: { action: 'announcement.send' }, order: { timestamp: 'DESC' }, take: 20 });
    return rows.map((r: any) => ({ id: r.id, at: r.timestamp, by: r.userId, ...(r.newValues ?? {}) }));
  }

  // Payments ----------------------------------------------------------------

  async payments(actor: Actor, q: { status?: string; page?: unknown; limit?: unknown }) {
    requireAdmin(actor);
    const { page, limit } = clampPage(q.page, q.limit);
    const qb = this.transactions
      .createQueryBuilder('t')
      .leftJoin('t.buyer', 'buyer')
      .leftJoin('t.seller', 'seller')
      .leftJoin('t.listing', 'l')
      .select([
        't.id', 't.amount', 't.status', 't.createdAt', 't.updatedAt', 't.listingId',
        'buyer.id', 'buyer.displayName', 'buyer.email', 'seller.id', 'seller.displayName', 'seller.email', 'l.id', 'l.title',
      ]);
    if (PAYMENT_STATUSES.includes(q.status as any)) qb.where('t.status = :status', { status: q.status });
    qb.orderBy('t.createdAt', 'DESC').skip((page - 1) * limit).take(limit);
    const [[data, total], byStatus] = await Promise.all([
      qb.getManyAndCount(),
      this.transactions.createQueryBuilder('t').select('t.status', 'status').addSelect('COUNT(*)', 'count').addSelect('COALESCE(SUM(t.amount), 0)', 'amount').groupBy('t.status').getRawMany(),
    ]);
    return {
      data: plain(data),
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
      summary: byStatus.map((s) => ({ status: s.status, count: Number(s.count), amount: Number(s.amount) })),
    };
  }

  // Bulk listing status -----------------------------------------------------------

  async bulkListingStatus(actor: Actor, idsRaw: unknown, status: unknown, reason: unknown) {
    if (!ADMIN_LISTING_STATUSES.includes(status as any)) throw new BadRequestException(`Status must be one of: ${ADMIN_LISTING_STATUSES.join(', ')}`);
    const ids = Array.isArray(idsRaw) ? [...new Set(idsRaw.map(Number).filter((n) => Number.isInteger(n) && n > 0))] : [];
    if (!ids.length) throw new BadRequestException('Choose at least one ad.');
    if (ids.length > MAX_BULK) throw new BadRequestException(`Change at most ${MAX_BULK} ads at a time.`);
    const found = await this.listings.find({ where: { id: In(ids) }, select: ['id', 'status', 'publishedAt'] });
    const note = typeof reason === 'string' ? reason.slice(0, 300) || null : null;
    for (const l of found) {
      const patch: Partial<Listing> = { status: status as string };
      if (status === 'active' && !l.publishedAt) patch.publishedAt = new Date();
      await this.listings.update({ id: l.id }, patch);
      await this.log(actor, 'listing.status', 'listings', l.id, { status: l.status }, { status, reason: note, bulk: true });
    }
    return { updated: found.length, missing: ids.length - found.length };
  }
}
