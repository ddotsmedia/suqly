import { ModerationService } from './moderation.service';

function make(listingStatus: string) {
  const flag = { id: 3, listingId: 9, flaggedByUserId: 5, status: 'pending' };
  const listing = { id: 9, userId: 7, title: 'Bike', status: listingStatus };
  const moderation = { findOne: jest.fn(async () => ({ ...flag })), save: jest.fn(async (x) => x) };
  const listings = { findOne: jest.fn(async () => listing), save: jest.fn(async (x) => x) };
  const notifications = { create: jest.fn((x) => x), save: jest.fn(async (x) => x) };
  const service = new ModerationService(moderation as any, listings as any, notifications as any);
  return { service, listing, listings, notifications };
}

describe('ModerationService.rejectFlag', () => {
  it.each(['active', 'reserved', 'paused', 'pending_review'])('takes a %s ad off the site and tells the owner', async (status) => {
    const { service, listing, listings, notifications } = make(status);
    await service.rejectFlag(3, 1, 'Prohibited item');
    expect(listing.status).toBe('on_hold');
    expect(listings.save).toHaveBeenCalled();
    expect(notifications.create).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, title: 'Your ad was put on hold' }));
  });

  it.each(['sold', 'expired', 'draft'])('leaves a %s ad alone', async (status) => {
    const { service, listing, listings } = make(status);
    await service.rejectFlag(3, 1, 'x');
    expect(listing.status).toBe(status);
    expect(listings.save).not.toHaveBeenCalled();
  });
});

describe('ModerationService job scam check', () => {
  const { service } = make('active');
  const job = (description: string) => ({ id: 1, title: 'Driver needed', description, category: 'jobs', price: 3000 }) as any;

  it.each([
    'Pay visa fee of AED 2000 before joining',
    'You must open a bank account in your name',
    'Receive money into your account and forward it',
    'Contact on WhatsApp only',
    'ادفع رسوم التأشيرة قبل البدء',
  ])('flags "%s"', async (d) => {
    expect(await service.checkListingForAutoFlag(job(d))).toMatch(/Job scam warning sign|whatsapp only/i);
  });

  it('leaves a normal job ad alone', async () => {
    expect(await service.checkListingForAutoFlag(job('Light vehicle licence, 2 years UAE experience. Visa and accommodation provided.'))).toBeNull();
  });

  it('only applies the job rules to job ads', async () => {
    expect(await service.checkListingForAutoFlag({ ...job('Open a bank account'), category: 'goods' })).toBeNull();
  });
});

describe('ModerationService property permit check (SQ-004)', () => {
  const { service } = make('active');
  const home = (attributes: Record<string, unknown>, price = 85000) =>
    ({ id: 2, title: 'Two bedroom apartment', description: 'Bright flat near the metro.', category: 'property', price, attributes }) as any;

  it('flags a property ad without a permit number', async () => {
    expect(await service.checkListingForAutoFlag(home({ purpose: 'rent' }))).toBe('Property ad has no permit number');
    expect(await service.checkListingForAutoFlag(home({ permitNumber: '   ' }))).toBe('Property ad has no permit number');
  });

  it('does not flag a property ad with a permit number', async () => {
    expect(await service.checkListingForAutoFlag(home({ permitNumber: '7123456789' }))).toBeNull();
  });

  it('still reports a suspicious price first', async () => {
    expect(await service.checkListingForAutoFlag(home({}, 1))).toBe('Suspiciously low price');
  });
});
