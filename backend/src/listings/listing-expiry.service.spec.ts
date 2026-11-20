import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { ListingExpiryService } from './listing-expiry.service';

describe('ListingExpiryService.renew', () => {
  const day = 86400000;
  const make = (ad: any) => {
    const listings = { findOne: jest.fn(async () => ad), save: jest.fn(async (x) => x) };
    return { s: new ListingExpiryService(listings as any, {} as any), listings };
  };

  it('brings an ended ad back for 90 days', async () => {
    const { s } = make({ id: 1, userId: 5, status: 'expired', expiresAt: new Date(Date.now() - day) });
    const r = await s.renew(1, 5);
    expect(r.status).toBe('active');
    expect(+r.expiresAt - Date.now()).toBeGreaterThan(89 * day);
  });

  it('extends a live ad only in its last 14 days', async () => {
    await expect(make({ id: 1, userId: 5, status: 'active', expiresAt: new Date(Date.now() + 40 * day) }).s.renew(1, 5)).rejects.toBeInstanceOf(BadRequestException);
    await expect(make({ id: 1, userId: 5, status: 'active', expiresAt: new Date(Date.now() + 2 * day) }).s.renew(1, 5)).resolves.toMatchObject({ status: 'active' });
  });

  it('refuses other sellers and other statuses', async () => {
    await expect(make({ id: 1, userId: 5, status: 'expired' }).s.renew(1, 6)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(make({ id: 1, userId: 5, status: 'on_hold' }).s.renew(1, 5)).rejects.toBeInstanceOf(BadRequestException);
  });
});
