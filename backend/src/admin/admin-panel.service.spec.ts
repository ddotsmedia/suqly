import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { AdminPanelService, clampPage, fillDays } from './admin-panel.service';

const repo = (overrides: Record<string, any> = {}) => ({
  findOne: jest.fn(),
  update: jest.fn(async () => ({})),
  delete: jest.fn(async () => ({})),
  save: jest.fn(async (x) => x),
  create: jest.fn((x) => x),
  ...overrides,
});

function make() {
  const users = repo();
  const listings = repo();
  const reports = repo();
  const reviews = repo();
  const audit = repo();
  const moderation = { approveFlag: jest.fn(async () => ({})), rejectFlag: jest.fn(async () => ({})) };
  const listingsService = { delete: jest.fn(async () => ['/uploads/a.webp']) };
  const storage = { remove: jest.fn(async () => undefined) };
  const notifications = repo();
  const service = new AdminPanelService(users as any, listings as any, reports as any, reviews as any, repo() as any, audit as any, moderation as any, listingsService as any, storage as any, notifications as any);
  return { service, users, listings, reports, reviews, audit, moderation, listingsService, storage, notifications };
}

const admin = { id: 1, role: 'admin' };
const moderator = { id: 2, role: 'moderator' };

describe('AdminPanelService', () => {
  it('clamps paging', () => {
    expect(clampPage('0', '500')).toEqual({ page: 1, limit: 100 });
    expect(clampPage('abc', undefined)).toEqual({ page: 1, limit: 20 });
    expect(clampPage('3', '10')).toEqual({ page: 3, limit: 10 });
  });

  it('fills missing days with zero', () => {
    const end = new Date('2026-11-16T12:00:00Z');
    expect(fillDays([{ day: '2026-11-15', count: '4' }], 3, end)).toEqual([
      { day: '2026-11-14', count: 0 },
      { day: '2026-11-15', count: 4 },
      { day: '2026-11-16', count: 0 },
    ]);
  });

  describe('setRole', () => {
    it('is admin only', async () => {
      const { service } = make();
      await expect(service.setRole(moderator, 5, 'admin')).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('rejects unknown roles and changing your own role', async () => {
      const { service } = make();
      await expect(service.setRole(admin, 5, 'superuser')).rejects.toBeInstanceOf(BadRequestException);
      await expect(service.setRole(admin, 1, 'buyer')).rejects.toThrow('your own role');
    });

    it('changes the role and writes the audit log', async () => {
      const { service, users, audit } = make();
      users.findOne.mockResolvedValue({ id: 5, role: 'buyer', email: 'x@y.ae' });
      await expect(service.setRole(admin, 5, 'moderator')).resolves.toEqual({ id: 5, role: 'moderator' });
      expect(users.update).toHaveBeenCalledWith({ id: 5 }, { role: 'moderator' });
      expect(audit.save).toHaveBeenCalledWith(expect.objectContaining({ userId: 1, action: 'user.role', recordId: 5, oldValues: { role: 'buyer' }, newValues: { role: 'moderator' } }));
    });
  });

  describe('setListingStatus', () => {
    it('only accepts admin statuses', async () => {
      const { service } = make();
      await expect(service.setListingStatus(admin, 9, 'sold')).rejects.toBeInstanceOf(BadRequestException);
    });

    it('404s for a missing listing', async () => {
      const { service, listings } = make();
      listings.findOne.mockResolvedValue(null);
      await expect(service.setListingStatus(admin, 9, 'paused')).rejects.toBeInstanceOf(NotFoundException);
    });

    it('sets publishedAt when activating a never-published ad, and logs it', async () => {
      const { service, listings, audit } = make();
      listings.findOne.mockResolvedValue({ id: 9, status: 'pending_review', publishedAt: null });
      await service.setListingStatus(moderator, 9, 'active', 'looks fine');
      expect(listings.update).toHaveBeenCalledWith({ id: 9 }, expect.objectContaining({ status: 'active', publishedAt: expect.any(Date) }));
      expect(audit.save).toHaveBeenCalledWith(expect.objectContaining({ action: 'listing.status', newValues: { status: 'active', reason: 'looks fine' } }));
    });
  });

  describe('resolveReport', () => {
    it('keep approves the flag, remove rejects it with the reason', async () => {
      const { service, reports, moderation } = make();
      reports.findOne.mockResolvedValue({ id: 3, status: 'pending', listingId: 9 });
      await service.resolveReport(moderator, 3, 'keep');
      expect(moderation.approveFlag).toHaveBeenCalledWith(3, 2);
      await service.resolveReport(moderator, 3, 'remove', 'scam');
      expect(moderation.rejectFlag).toHaveBeenCalledWith(3, 2, 'scam');
    });

    it('refuses an unknown action or an already handled report', async () => {
      const { service, reports } = make();
      await expect(service.resolveReport(admin, 3, 'delete')).rejects.toBeInstanceOf(BadRequestException);
      reports.findOne.mockResolvedValue({ id: 3, status: 'approved', listingId: 9 });
      await expect(service.resolveReport(admin, 3, 'keep')).rejects.toThrow('already been handled');
    });

    it('bulk resolve reports which ids failed', async () => {
      const { service, reports } = make();
      reports.findOne.mockImplementation(async ({ where }: any) => (where.id === 4 ? null : { id: where.id, status: 'pending', listingId: 1 }));
      const out = await service.resolveReports(admin, [3, 4, 'x', 3], 'keep');
      expect(out.done).toEqual([3]);
      expect(out.failed).toEqual([{ id: 4, error: 'Report not found' }]);
    });
  });

  it('deletes a review and keeps a copy in the audit log', async () => {
    const { service, reviews, audit } = make();
    reviews.findOne.mockResolvedValue({ id: 7, rating: 1, comment: 'spam', reviewerId: 3, sellerId: 4 });
    await service.deleteReview(admin, 7);
    expect(reviews.delete).toHaveBeenCalledWith({ id: 7 });
    expect(audit.save).toHaveBeenCalledWith(expect.objectContaining({ action: 'review.delete', oldValues: expect.objectContaining({ comment: 'spam' }) }));
  });
});

describe('AdminPanelService.deleteReportedAd', () => {
  it('only admins can delete, and a reason is required', async () => {
    const { service } = make();
    await expect(service.deleteReportedAd(moderator as any, 7, 'spam ad')).rejects.toThrow('Only admins');
    await expect(service.deleteReportedAd(admin as any, 7, ' ')).rejects.toThrow('reason');
  });

  it('deletes the ad as admin, removes photos, tells the owner and logs it', async () => {
    const { service, reports, listings, listingsService, storage, notifications, audit } = make();
    reports.findOne.mockResolvedValue({ id: 7, listingId: 63, reason: 'Suspiciously low price' });
    listings.findOne.mockResolvedValue({ id: 63, title: 'Test bike', userId: 4, status: 'active', category: 'goods', price: '1' });
    await expect(service.deleteReportedAd(admin as any, 7, 'Fake listing')).resolves.toEqual({ listingId: 63, deleted: true });
    expect(listingsService.delete).toHaveBeenCalledWith(63, 1, { asAdmin: true });
    expect(storage.remove).toHaveBeenCalledWith('/uploads/a.webp');
    expect(notifications.save).toHaveBeenCalled();
    expect(audit.save).toHaveBeenCalled();
  });
});
