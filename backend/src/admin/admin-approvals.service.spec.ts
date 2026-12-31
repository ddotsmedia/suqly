import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AdminApprovalsService, MAX_BULK_APPROVE } from './admin-approvals.service';
import { cleanModeration } from '../settings/settings.service';

describe('AdminApprovalsService', () => {
  const actor = { id: 1, role: 'moderator' };
  const make = (ad: any, affected = 1) => {
    const listings = { findOne: jest.fn(async () => ad), update: jest.fn(async () => ({ affected })), count: jest.fn() };
    const notifications = { create: jest.fn((x) => x), save: jest.fn(async (x) => x) };
    const audit = { create: jest.fn((x) => x), save: jest.fn(async (x) => x) };
    const listingsService = { delete: jest.fn(async () => ['https://x/p.jpg']) };
    const storage = { remove: jest.fn(async () => undefined) };
    const service = new AdminApprovalsService(listings as any, {} as any, {} as any, notifications as any, audit as any, listingsService as any, storage as any);
    return { service, listings, notifications, audit, listingsService, storage };
  };
  const pending = { id: 5, userId: 9, title: 'iPhone 15', status: 'pending_review' };

  it('approves: ad goes live with publish and expiry dates, seller told, action logged', async () => {
    const { service, listings, notifications, audit } = make(pending);
    await expect(service.approve(actor, 5)).resolves.toEqual({ id: 5, status: 'active' });
    const [where, patch] = listings.update.mock.calls[0] as any[];
    expect(where).toEqual({ id: 5, status: 'pending_review' });
    expect(patch.status).toBe('active');
    expect(patch.expiresAt.getTime() - patch.publishedAt.getTime()).toBe(90 * 86_400_000);
    expect(notifications.save).toHaveBeenCalledWith(expect.objectContaining({ userId: 9, title: 'Your ad is live' }));
    expect(audit.save).toHaveBeenCalledWith(expect.objectContaining({ action: 'listing.approve', recordId: 5 }));
  });

  it('refuses ads that are not waiting, or were decided by someone else meanwhile', async () => {
    await expect(make({ ...pending, status: 'active' }).service.approve(actor, 5)).rejects.toBeInstanceOf(BadRequestException);
    await expect(make(pending, 0).service.approve(actor, 5)).rejects.toBeInstanceOf(BadRequestException);
    await expect(make(null).service.approve(actor, 5)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects back to drafts with the reason, and needs a reason', async () => {
    const { service, listings, notifications } = make(pending);
    await expect(service.reject(actor, 5, '  ')).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.reject(actor, 5, 'Add real photos of the phone')).resolves.toEqual({ id: 5, status: 'draft' });
    expect(listings.update).toHaveBeenCalledWith({ id: 5, status: 'pending_review' }, { status: 'draft' });
    expect(notifications.save).toHaveBeenCalledWith(expect.objectContaining({ title: 'Your ad needs changes', body: expect.stringContaining('Add real photos of the phone') }));
  });

  it('admin deletes a waiting ad without a reason: ad and photos removed, seller told, logged', async () => {
    const { service, listingsService, storage, notifications, audit } = make(pending);
    await expect(service.remove({ id: 1, role: 'admin' }, 5)).resolves.toEqual({ id: 5, deleted: true });
    expect(listingsService.delete).toHaveBeenCalledWith(5, 1, { asAdmin: true });
    expect(storage.remove).toHaveBeenCalledWith('https://x/p.jpg');
    expect(notifications.save).toHaveBeenCalledWith(expect.objectContaining({ userId: 9, body: 'Your ad "iPhone 15" was removed by Suqly.' }));
    expect(audit.save).toHaveBeenCalledWith(expect.objectContaining({ action: 'listing.delete', recordId: 5 }));
  });

  it('delete is for admins and waiting ads only', async () => {
    const mod = make(pending);
    await expect(mod.service.remove(actor, 5)).rejects.toThrow('Only admins');
    await expect(make({ ...pending, status: 'active' }).service.remove({ id: 1, role: 'admin' }, 5)).rejects.toBeInstanceOf(BadRequestException);
    expect(mod.listingsService.delete).not.toHaveBeenCalled();
  });

  it('bulk approve reports each result and caps the batch', async () => {
    const { service } = make(pending);
    await expect(service.approveMany(actor, [5, 5, 'x', 6])).resolves.toEqual({ done: [5, 6], failed: [] });
    await expect(service.approveMany(actor, [])).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.approveMany(actor, Array.from({ length: MAX_BULK_APPROVE + 1 }, (_, i) => i + 1))).rejects.toBeInstanceOf(BadRequestException);
  });

  it('approval setting defaults to on and only accepts a boolean', () => {
    expect(cleanModeration(undefined)).toEqual({ approveNewAds: true });
    expect(cleanModeration({ approveNewAds: false })).toEqual({ approveNewAds: false });
    expect(cleanModeration({ approveNewAds: 'no' })).toEqual({ approveNewAds: true });
  });
});
