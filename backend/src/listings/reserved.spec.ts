import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { ListingsService } from './listings.service';

function serviceWith(listing: any) {
  const repo = { findOne: jest.fn(async () => listing), save: jest.fn(async (l: any) => l) };
  return Object.assign(Object.create(ListingsService.prototype), { listingsRepository: repo }) as ListingsService;
}

describe('reserved status', () => {
  it('reserves an active ad and releases it again', async () => {
    const l = { id: 1, userId: 7, status: 'active' };
    const s = serviceWith(l);
    expect((await s.setReserved(1, 7, true)).status).toBe('reserved');
    expect((await s.setReserved(1, 7, false)).status).toBe('active');
  });
  it('refuses other users and wrong states', async () => {
    await expect(serviceWith({ id: 1, userId: 7, status: 'active' }).setReserved(1, 8, true)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(serviceWith({ id: 1, userId: 7, status: 'on_hold' }).setReserved(1, 7, true)).rejects.toBeInstanceOf(BadRequestException);
    await expect(serviceWith({ id: 1, userId: 7, status: 'active' }).setReserved(1, 7, false)).rejects.toThrow(/Only reserved/);
  });
  it('lets a reserved ad be marked sold', async () => {
    expect((await serviceWith({ id: 1, userId: 7, status: 'reserved' }).markSold(1, 7)).status).toBe('sold');
  });
});
