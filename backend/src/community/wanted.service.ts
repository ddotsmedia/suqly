import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, MoreThan, Repository } from 'typeorm';
import { WantedPost } from './community.entities';
import { Listing } from '../listings/listing.entity';
import { User } from '../users/user.entity';
import { Notification } from '../notifications/notification.entity';
import { MessagesService } from '../messages/messages.service';
import { BlocksService } from '../blocks/blocks.service';
import { LISTING_CATEGORIES, LISTING_EMIRATES } from '../listings/listings.service';
import { cleanText, publicTextProblem } from './text-rules';

export const WANTED_DAYS = 30;
export const WANTED_OPEN_MAX = 5;

@Injectable()
export class WantedService {
  constructor(
    @InjectRepository(WantedPost) private wanted: Repository<WantedPost>,
    @InjectRepository(Listing) private listings: Repository<Listing>,
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Notification) private notifications: Repository<Notification>,
    private messages: MessagesService,
    private blocks: BlocksService,
  ) {}

  async list(q: { category?: string; emirate?: string; q?: string; page?: unknown }) {
    const page = Math.max(1, Math.min(50, Number(q.page) || 1));
    const qb = this.wanted
      .createQueryBuilder('w')
      .leftJoin(User, 'u', 'u.id = w.userId')
      .addSelect(['u.displayName', 'u.username'])
      .where("w.status = 'open'")
      .andWhere('w.expiresAt > now()');
    if (q.category && LISTING_CATEGORIES.includes(q.category)) qb.andWhere('w.category = :c', { c: q.category });
    if (q.emirate && LISTING_EMIRATES.includes(q.emirate)) qb.andWhere('w.emirate = :e', { e: q.emirate });
    const text = cleanText(q.q, 60);
    if (text) {
      const like = `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
      qb.andWhere(new Brackets((b) => b.where('w.title ILIKE :t', { t: like }).orWhere('w.description ILIKE :t', { t: like })));
    }
    const [rows, total] = await Promise.all([
      qb.clone().orderBy('w.createdAt', 'DESC').offset((page - 1) * 20).limit(20).getRawAndEntities(),
      qb.getCount(),
    ]);
    const data = rows.entities.map((w, i) => ({ ...w, poster: rows.raw[i]?.u_display_name || rows.raw[i]?.u_displayName || rows.raw[i]?.u_username || 'Member' }));
    return { data, total, page, pages: Math.ceil(total / 20) };
  }

  async get(id: number) {
    const w = await this.wanted.findOne({ where: { id } });
    if (!w) throw new NotFoundException('This request was not found');
    const u = await this.users.findOne({ where: { id: w.userId }, select: ['id', 'displayName', 'username', 'createdAt'] });
    return { ...w, poster: u?.displayName || u?.username || 'Member', posterSince: u?.createdAt ?? null };
  }

  async create(userId: number, body: Record<string, unknown>) {
    const title = cleanText(body?.title, 120);
    const description = cleanText(body?.description, 1000);
    const category = String(body?.category ?? '');
    const emirate = String(body?.emirate ?? '');
    const budgetRaw = body?.budget === undefined || body?.budget === '' || body?.budget === null ? null : Number(String(body.budget).replace(/,/g, ''));
    if (title.length < 5) throw new BadRequestException('Say what you are looking for in at least 5 characters.');
    if (!LISTING_CATEGORIES.includes(category)) throw new BadRequestException('Choose a category.');
    if (!LISTING_EMIRATES.includes(emirate)) throw new BadRequestException('Choose an emirate.');
    if (budgetRaw !== null && (!Number.isFinite(budgetRaw) || budgetRaw < 0 || budgetRaw > 100_000_000)) throw new BadRequestException('Enter a budget in AED, or leave it empty.');
    const problem = publicTextProblem(`${title} ${description}`);
    if (problem) throw new BadRequestException(problem);
    const open = await this.wanted.count({ where: { userId, status: 'open', expiresAt: MoreThan(new Date()) } });
    if (open >= WANTED_OPEN_MAX) throw new BadRequestException(`You can have ${WANTED_OPEN_MAX} open requests. Close one you no longer need first.`);
    return this.wanted.save(
      this.wanted.create({ userId, title, description: description || null, category, emirate, budget: budgetRaw === null ? null : Math.round(budgetRaw), status: 'open', expiresAt: new Date(Date.now() + WANTED_DAYS * 86400_000) }),
    );
  }

  async mine(userId: number) {
    return this.wanted.find({ where: { userId }, order: { createdAt: 'DESC' }, take: 50 });
  }

  async close(id: number, userId: number) {
    const w = await this.wanted.findOne({ where: { id } });
    if (!w) throw new NotFoundException('This request was not found');
    if (w.userId !== userId) throw new ForbiddenException('Only the person who posted this can close it');
    w.status = 'closed';
    return this.wanted.save(w);
  }

  // A seller answers with one of their live ads; this starts a normal Suqly chat on that ad.
  async respond(id: number, sellerId: number, body: { listingId?: unknown; message?: unknown }) {
    const w = await this.wanted.findOne({ where: { id } });
    if (!w || w.status !== 'open' || new Date(w.expiresAt) < new Date()) throw new BadRequestException('This request is closed.');
    if (w.userId === sellerId) throw new BadRequestException('This is your own request.');
    const listing = await this.listings.findOne({ where: { id: Number(body?.listingId) } });
    if (!listing || listing.userId !== sellerId) throw new BadRequestException('Choose one of your ads.');
    if (listing.status !== 'active' && listing.status !== 'reserved') throw new BadRequestException('Choose an ad that is live.');
    if ((await this.blocks.isBlocked(w.userId, sellerId)) || (await this.blocks.isBlocked(sellerId, w.userId))) {
      throw new ForbiddenException('You cannot message this member.');
    }
    const note = cleanText(body?.message, 500);
    const problem = note ? publicTextProblem(note) : null;
    if (problem) throw new BadRequestException(problem.replace('Buyers and sellers talk', 'You can share details'));
    await this.messages.createMessage(listing.id, sellerId, w.userId, `Re your Wanted post "${w.title}": I have "${listing.title}".${note ? ` ${note}` : ''}`);
    await this.wanted.increment({ id }, 'replies', 1);
    await this.notifications.save(
      this.notifications.create({ userId: w.userId, title: 'A seller replied to your Wanted post', body: `Someone has "${listing.title}" for your request "${w.title}". /listings/${listing.id}`, topic: 'wanted_reply', isRead: false }),
    );
    return { chatWith: sellerId, listingId: listing.id };
  }
}
