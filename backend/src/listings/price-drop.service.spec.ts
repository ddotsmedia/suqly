import { PriceDropService } from './price-drop.service';

describe('PriceDropService', () => {
  const listing = { id: 12, userId: 1, title: 'iPhone 14 Pro', status: 'active' };
  let wishlist: { find: jest.Mock };
  let notifications: { create: jest.Mock; save: jest.Mock };
  let service: PriceDropService;

  beforeEach(() => {
    wishlist = { find: jest.fn(async () => [{ userId: 2 }, { userId: 3 }, { userId: '3' }]) };
    notifications = { create: jest.fn((d) => d), save: jest.fn(async (d) => d) };
    service = new PriceDropService(wishlist as any, notifications as any);
  });

  it('notifies each person who saved the listing once', async () => {
    const n = await service.notify(listing, '3200.00', 2900);
    expect(n).toBe(2);
    const saved = notifications.save.mock.calls[0][0];
    expect(saved.map((s: any) => s.userId)).toEqual([2, 3]);
    expect(saved[0]).toMatchObject({
      title: 'Price drop: iPhone 14 Pro',
      body: 'Now AED 2,900, down from AED 3,200 (9% less). /listings/12',
      topic: 'price_drop',
      isRead: false,
    });
  });

  it('excludes the seller from the wishlist query', async () => {
    await service.notify(listing, 3200, 2900);
    const where = wishlist.find.mock.calls[0][0].where;
    expect(where.listingId).toBe(12);
    expect(where.userId).toMatchObject({ _type: 'not', _value: 1 });
  });

  it.each([
    ['a price rise', 3200, 3500],
    ['no change', 3200, 3200],
    ['no previous price', null, 2900],
    ['a zero price', 3200, 0],
  ])('does nothing for %s', async (_label, before, after) => {
    expect(await service.notify(listing, before, after)).toBe(0);
    expect(wishlist.find).not.toHaveBeenCalled();
  });

  it('does nothing for listings that are not live', async () => {
    expect(await service.notify({ ...listing, status: 'draft' }, 3200, 2900)).toBe(0);
    expect(await service.notify({ ...listing, status: 'sold' }, 3200, 2900)).toBe(0);
  });

  it('never throws when the database fails', async () => {
    notifications.save.mockRejectedValueOnce(new Error('db down'));
    await expect(service.notify(listing, 3200, 2900)).resolves.toBe(0);
  });
});
