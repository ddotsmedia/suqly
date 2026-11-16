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
