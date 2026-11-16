import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { bumpAvailability, ListingsService } from './listings.service';

const DAY = 86_400_000;

describe('bump', () => {
  const now = new Date('2026-11-16T10:00:00Z');

  it('allows a bump 7 days after publishing, not before', () => {
    expect(bumpAvailability(new Date(now.getTime() - 7 * DAY), now)).toEqual({ canBump: true, nextAt: null });
    const r = bumpAvailability(new Date(now.getTime() - 2 * DAY), now);
    expect(r.canBump).toBe(false);
    expect(r.nextAt!.getTime()).toBe(now.getTime() + 5 * DAY);
    expect(bumpAvailability(null, now).canBump).toBe(true);
  });

  function serviceWith(listing: any) {
    const repo = { findOne: jest.fn(async () => listing), save: jest.fn(async (l: any) => l) };
    return { service: Object.assign(Object.create(ListingsService.prototype), { listingsRepository: repo }) as ListingsService, repo };
  }

  it('moves an eligible ad to the top', async () => {
    const { service, repo } = serviceWith({ id: 1, userId: 7, status: 'active', publishedAt: new Date(Date.now() - 8 * DAY) });
    const out = await service.bump(1, 7);
    expect(Date.now() - out.publishedAt.getTime()).toBeLessThan(5000);
    expect(repo.save).toHaveBeenCalled();
  });

  it('refuses other users, inactive ads and early bumps', async () => {
    await expect(serviceWith({ id: 1, userId: 7, status: 'active', publishedAt: null }).service.bump(1, 8)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(serviceWith({ id: 1, userId: 7, status: 'sold', publishedAt: null }).service.bump(1, 7)).rejects.toBeInstanceOf(BadRequestException);
    await expect(serviceWith({ id: 1, userId: 7, status: 'active', publishedAt: new Date() }).service.bump(1, 7)).rejects.toThrow(/again on/);
  });
});
