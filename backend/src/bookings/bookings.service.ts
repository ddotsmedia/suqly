import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Listing } from '../listings/listing.entity';
import { Notification } from '../notifications/notification.entity';
import { BOOKING_SLOTS, Booking, BookingStatus } from './booking.entity';

export const MAX_DAYS_AHEAD = 90;
const MAX_OPEN_PER_AD = 3;
export const SLOT_LABEL: Record<string, string> = { morning: 'morning (8am to 12pm)', afternoon: 'afternoon (12pm to 5pm)', evening: 'evening (5pm to 9pm)' };

const text = (v: unknown, max: number) => {
  if (typeof v !== 'string') return null;
  const t = v.replace(/[ \t]+/g, ' ').trim().slice(0, max);
  return t || null;
};

// Today's date in Dubai (UTC+4, no daylight saving), YYYY-MM-DD.
export const dubaiToday = (now = new Date()) => new Date(now.getTime() + 4 * 3600_000).toISOString().slice(0, 10);

// The requested day must be a real date from today (Dubai) up to MAX_DAYS_AHEAD days ahead.
export function checkDay(day: unknown, now = new Date()): string {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new BadRequestException('Choose a date.');
  const d = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== day) throw new BadRequestException('Choose a valid date.');
  const today = dubaiToday(now);
  const last = new Date(new Date(`${today}T00:00:00Z`).getTime() + MAX_DAYS_AHEAD * 86_400_000).toISOString().slice(0, 10);
  if (day < today) throw new BadRequestException('Choose today or a later date.');
  if (day > last) throw new BadRequestException(`Bookings can be made up to ${MAX_DAYS_AHEAD} days ahead.`);
  return day;
}

const prettyDay = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

@Injectable()
export class BookingsService {
  constructor(
    @InjectRepository(Booking) private bookings: Repository<Booking>,
    @InjectRepository(Listing) private listings: Repository<Listing>,
    @InjectRepository(Notification) private notifications: Repository<Notification>,
  ) {}

  private notify(userId: number, title: string, body: string) {
    return this.notifications.save(this.notifications.create({ userId, title, body, topic: 'bookings' }));
  }

  async request(customerId: number, listingId: number, input: any) {
    const listing = await this.listings.findOne({ where: { id: listingId }, select: ['id', 'userId', 'title', 'category', 'status'] });
    if (!listing || listing.category !== 'services') throw new NotFoundException('Service ad not found');
    if (listing.status !== 'active') throw new BadRequestException('This service is not taking bookings right now.');
    if (Number(listing.userId) === customerId) throw new BadRequestException("You can't book your own service.");
    const day = checkDay(input?.day);
    if (!(BOOKING_SLOTS as readonly string[]).includes(input?.slot)) throw new BadRequestException('Choose a time of day.');
    const open = await this.bookings.count({ where: { listingId, customerId, status: In(['requested', 'accepted']) } });
    if (open >= MAX_OPEN_PER_AD) throw new BadRequestException(`You already have ${MAX_OPEN_PER_AD} open bookings for this service.`);

    const saved = await this.bookings.save(
      this.bookings.create({
        listingId, customerId, providerId: Number(listing.userId), day, slot: input.slot, status: 'requested',
        area: text(input?.area, 200), note: text(input?.note, 1000),
      }),
    );
    await this.notify(Number(listing.userId), 'New booking request', `Someone wants to book "${listing.title}" on ${prettyDay(day)}, ${SLOT_LABEL[input.slot]}. Accept or decline it in My bookings.`);
    return { id: Number(saved.id), status: saved.status };
  }

  private async withListings(rows: Booking[]) {
    const listings = rows.length
      ? await this.listings.find({ where: { id: In([...new Set(rows.map((b) => b.listingId))]) }, select: ['id', 'title', 'status', 'emirate', 'price', 'currency', 'attributes'] })
      : [];
    const byId = new Map<number, Listing>((listings as Listing[]).map((l) => [Number(l.id), l] as const));
    return rows.map((b) => {
      const l = byId.get(Number(b.listingId));
      return {
        id: Number(b.id), status: b.status, day: b.day, slot: b.slot, area: b.area, note: b.note, providerNote: b.providerNote,
        createdAt: b.createdAt, updatedAt: b.updatedAt, customerId: Number(b.customerId), providerId: Number(b.providerId),
        service: l ? { id: Number(l.id), title: l.title, open: l.status === 'active', emirate: l.emirate, price: l.price, currency: l.currency, priceUnit: (l.attributes as any)?.priceUnit ?? null } : null,
      };
    });
  }

  async mine(customerId: number) {
    return this.withListings(await this.bookings.find({ where: { customerId }, order: { day: 'DESC', createdAt: 'DESC' }, take: 200 }));
  }

  async received(providerId: number) {
    return this.withListings(await this.bookings.find({ where: { providerId }, order: { createdAt: 'DESC' }, take: 300 }));
  }

  // Provider actions: accept or decline a request; mark an accepted booking done.
  async respond(providerId: number, id: number, action: 'accept' | 'decline' | 'complete', note: unknown) {
    const b = await this.bookings.findOne({ where: { id } });
    if (!b || Number(b.providerId) !== providerId) throw new NotFoundException('Booking not found');
    const from: Record<string, BookingStatus> = { accept: 'requested', decline: 'requested', complete: 'accepted' };
    const to: Record<string, BookingStatus> = { accept: 'accepted', decline: 'declined', complete: 'completed' };
    if (b.status !== from[action]) throw new BadRequestException(`This booking is ${b.status}.`);
    const providerNote = text(note, 500);
    const res = await this.bookings.update({ id, status: from[action] }, { status: to[action], ...(providerNote ? { providerNote } : {}) });
    if (!res.affected) throw new BadRequestException('This booking just changed. Refresh and try again.');
    if (action !== 'complete') {
      const l = await this.listings.findOne({ where: { id: b.listingId }, select: ['id', 'title'] });
      const when = `${prettyDay(b.day)}, ${SLOT_LABEL[b.slot] ?? b.slot}`;
      await this.notify(
        Number(b.customerId),
        action === 'accept' ? 'Booking confirmed' : 'Booking declined',
        action === 'accept'
          ? `Your booking for "${l?.title ?? 'a service'}" on ${when} was accepted.${providerNote ? ` Note: ${providerNote}` : ''}`
          : `Your booking for "${l?.title ?? 'a service'}" on ${when} was declined.${providerNote ? ` Reason: ${providerNote}` : ''} You can choose another time.`,
      );
    }
    return { id, status: to[action] };
  }

  // Customer: cancel a request or an accepted booking.
  async cancel(customerId: number, id: number) {
    const b = await this.bookings.findOne({ where: { id } });
    if (!b || Number(b.customerId) !== customerId) throw new NotFoundException('Booking not found');
    if (b.status !== 'requested' && b.status !== 'accepted') throw new BadRequestException(`This booking is ${b.status}.`);
    await this.bookings.update(id, { status: 'cancelled' });
    const l = await this.listings.findOne({ where: { id: b.listingId }, select: ['id', 'title'] });
    await this.notify(Number(b.providerId), 'Booking cancelled', `The booking for "${l?.title ?? 'your service'}" on ${prettyDay(b.day)} was cancelled by the customer.`);
    return { id, status: 'cancelled' };
  }

  // Open requests per service ad, for the owner's ad page.
  async pendingCount(providerId: number, listingId: number) {
    return this.bookings.count({ where: { providerId, listingId, status: 'requested' } });
  }
}
