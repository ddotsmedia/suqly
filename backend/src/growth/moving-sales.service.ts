import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, MoreThanOrEqual, Repository } from 'typeorm';
import { Listing } from '../listings/listing.entity';
import { User } from '../users/user.entity';
import { isDeletedUser, isSuspended } from '../users/account.service';
import { MovingSale } from './growth.entities';

// Personal items only; job, property, service and business ads are not part of a moving sale.
export const SALE_CATEGORIES = ['goods', 'motors'];

export const dubaiToday = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai' }).format(now);

const publicSeller = (u?: User) =>
  u ? { id: Number(u.id), name: u.displayName?.trim() || 'Suqly member' } : null;

@Injectable()
export class MovingSalesService {
  constructor(
    @InjectRepository(MovingSale) private sales: Repository<MovingSale>,
    @InjectRepository(Listing) private listings: Repository<Listing>,
    @InjectRepository(User) private users: Repository<User>,
  ) {}

  private items(userIds: number[]) {
    return this.listings.find({
      where: { userId: In(userIds), status: In(['active', 'reserved']), category: In(SALE_CATEGORIES) },
      relations: ['images'],
      order: { publishedAt: 'DESC' },
      take: 500,
    });
  }

  mine(userId: number) {
    return this.sales.findOne({ where: { userId } });
  }

  async save(userId: number, body: { leavingDate?: unknown; note?: unknown; takeAllPrice?: unknown }) {
    const date = typeof body?.leavingDate === 'string' ? body.leavingDate : '';
    const real = /^\d{4}-\d{2}-\d{2}$/.test(date) && new Date(`${date}T00:00:00Z`).toISOString().startsWith(date);
    const limit = dubaiToday(new Date(Date.now() + 183 * 86400_000));
    if (!real || date < dubaiToday() || date > limit) throw new BadRequestException('Choose a leaving date within the next 6 months');
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 300) || null : null;
    let takeAllPrice: number | null = null;
    if (body.takeAllPrice !== undefined && body.takeAllPrice !== null && body.takeAllPrice !== '') {
      const n = Number(body.takeAllPrice);
      if (!Number.isInteger(n) || n < 1 || n > 10_000_000) throw new BadRequestException('The take-all price must be a whole number in AED');
      takeAllPrice = n;
    }
    await this.sales.save(this.sales.create({ userId, leavingDate: date, note, takeAllPrice }));
    return this.mine(userId);
  }

  async remove(userId: number) {
    await this.sales.delete({ userId });
    return { removed: true };
  }

  // One seller's sale page.
  async get(userId: number) {
    const sale = await this.sales.findOne({ where: { userId } });
    if (!sale || sale.leavingDate < dubaiToday()) throw new NotFoundException('This sale has ended');
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user || isDeletedUser(user) || isSuspended(user)) throw new NotFoundException('This sale has ended');
    return { sale, seller: publicSeller(user), items: await this.items([userId]) };
  }

  // Current sales that still have something to sell, ending soonest first.
  async list() {
    const sales = await this.sales.find({ where: { leavingDate: MoreThanOrEqual(dubaiToday()) }, order: { leavingDate: 'ASC' }, take: 100 });
    if (!sales.length) return [];
    const ids = sales.map((s) => s.userId);
    const [users, items] = await Promise.all([this.users.find({ where: { id: In(ids) } }), this.items(ids)]);
    return sales
      .map((s) => {
        const user = users.find((u) => Number(u.id) === s.userId);
        const own = items.filter((l) => Number(l.userId) === s.userId);
        return !user || isDeletedUser(user) || isSuspended(user) || !own.length
          ? null
          : { userId: s.userId, leavingDate: s.leavingDate, takeAllPrice: s.takeAllPrice, seller: publicSeller(user), count: own.length, cover: own.find((l) => l.images?.length)?.images[0] ?? null };
      })
      .filter(Boolean);
  }
}
