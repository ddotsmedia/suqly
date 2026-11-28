import { BadRequestException, NotFoundException } from '@nestjs/common';
import { BookingsService, checkDay, dubaiToday } from './bookings.service';

const repo = (o: Record<string, any> = {}) => ({
  findOne: jest.fn(async () => null),
  find: jest.fn(async () => []),
  count: jest.fn(async () => 0),
  save: jest.fn(async (x: any) => ({ id: 1, ...x })),
  create: jest.fn((x: any) => x),
  update: jest.fn(async () => ({ affected: 1 })),
  ...o,
});

const service = (o: { listing?: any; booking?: any; open?: number; affected?: number } = {}) => {
  const bookings = repo({ findOne: jest.fn(async () => o.booking ?? null), count: jest.fn(async () => o.open ?? 0), update: jest.fn(async () => ({ affected: o.affected ?? 1 })) });
  const listings = repo({ findOne: jest.fn(async () => o.listing ?? null) });
  const notifications = repo();
  return { s: new BookingsService(bookings as any, listings as any, notifications as any), bookings, notifications };
};

const ad = { id: 20, userId: '7', title: 'AC servicing', category: 'services', status: 'active' };
const tomorrow = () => new Date(new Date(`${dubaiToday()}T00:00:00Z`).getTime() + 86_400_000).toISOString().slice(0, 10);

describe('checkDay', () => {
  const now = new Date('2026-11-28T21:00:00Z'); // 01:00 on 29 Nov in Dubai
  it('uses Dubai dates: today in Dubai is allowed, yesterday is not', () => {
    expect(checkDay('2026-11-29', now)).toBe('2026-11-29');
    expect(() => checkDay('2026-11-28', now)).toThrow(/today or a later/);
  });
  it('refuses invalid dates and dates too far ahead', () => {
    expect(() => checkDay('2026-02-30', now)).toThrow(/valid date/);
    expect(() => checkDay('tomorrow', now)).toThrow(BadRequestException);
    expect(() => checkDay('2027-06-01', now)).toThrow(/90 days/);
  });
});

describe('BookingsService.request', () => {
  it('books a service and tells the provider', async () => {
    const { s, bookings, notifications } = service({ listing: ad });
    await expect(s.request(3, 20, { day: tomorrow(), slot: 'morning', area: ' JLT ', note: '2 split units' })).resolves.toEqual({ id: 1, status: 'requested' });
    expect(bookings.save).toHaveBeenCalledWith(expect.objectContaining({ listingId: 20, customerId: 3, providerId: 7, slot: 'morning', area: 'JLT' }));
    expect(notifications.save).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, title: 'New booking request' }));
  });
  it('refuses non-service ads, own ads, bad slots and too many open bookings', async () => {
    await expect(service({ listing: { ...ad, category: 'goods' } }).s.request(3, 20, { day: tomorrow(), slot: 'morning' })).rejects.toBeInstanceOf(NotFoundException);
    await expect(service({ listing: ad }).s.request(7, 20, { day: tomorrow(), slot: 'morning' })).rejects.toThrow(/own service/);
    await expect(service({ listing: ad }).s.request(3, 20, { day: tomorrow(), slot: 'night' })).rejects.toThrow(/time of day/);
    await expect(service({ listing: ad, open: 3 }).s.request(3, 20, { day: tomorrow(), slot: 'evening' })).rejects.toThrow(/3 open bookings/);
  });
});

describe('BookingsService responses', () => {
  const b = { id: 5, listingId: 20, customerId: '3', providerId: '7', day: '2026-12-01', slot: 'morning', status: 'requested' };
  it('only the provider can accept; the customer is told', async () => {
    const { s, notifications } = service({ booking: b, listing: ad });
    await expect(s.respond(8, 5, 'accept', '')).rejects.toBeInstanceOf(NotFoundException);
    await expect(s.respond(7, 5, 'accept', 'Bring the remote')).resolves.toEqual({ id: 5, status: 'accepted' });
    expect(notifications.save).toHaveBeenCalledWith(expect.objectContaining({ userId: 3, title: 'Booking confirmed', body: expect.stringContaining('Bring the remote') }));
  });
  it('follows the allowed order and refuses races', async () => {
    await expect(service({ booking: b }).s.respond(7, 5, 'complete', '')).rejects.toThrow(/requested/);
    await expect(service({ booking: b, affected: 0 }).s.respond(7, 5, 'decline', '')).rejects.toThrow(/just changed/);
  });
  it('the customer can cancel an open booking, not a finished one', async () => {
    const { s, notifications } = service({ booking: { ...b, status: 'accepted' }, listing: ad });
    await expect(s.cancel(3, 5)).resolves.toEqual({ id: 5, status: 'cancelled' });
    expect(notifications.save).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, title: 'Booking cancelled' }));
    await expect(service({ booking: { ...b, status: 'completed' } }).s.cancel(3, 5)).rejects.toThrow(/completed/);
    await expect(service({ booking: b }).s.cancel(9, 5)).rejects.toBeInstanceOf(NotFoundException);
  });
});
