import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { AdminUsersService } from './admin-users.service';

const admin = { id: 1, role: 'admin' };
const mod = { id: 2, role: 'moderator' };
const buyer = { id: 7, username: 'mp', email: 'seller@mp.ae', phone: null, role: 'buyer', displayName: 'S', sellerBio: null, emailVerified: true, phoneVerified: false, idVerified: false, profileVerified: false };

function make(user: any = buyer, taken = 0) {
  const qb = { where: jest.fn().mockReturnThis(), getCount: jest.fn().mockResolvedValue(taken) };
  const users = { findOne: jest.fn().mockResolvedValue(user), update: jest.fn(), createQueryBuilder: jest.fn(() => qb) };
  const listings = { find: jest.fn().mockResolvedValue([]), update: jest.fn() };
  const notifications = { save: jest.fn(), create: jest.fn((x) => x) };
  const audit = { save: jest.fn(), create: jest.fn((x) => x), find: jest.fn().mockResolvedValue([]), findOne: jest.fn().mockResolvedValue(null) };
  const accounts = { deleteAccount: jest.fn() };
  const service = new AdminUsersService(users as any, listings as any, notifications as any, audit as any, accounts as any);
  return { service, users, listings, notifications, audit, accounts };
}

describe('AdminUsersService', () => {
  it('refuses own account, deleted accounts and staff accounts for moderators', async () => {
    await expect(make().service.updateProfile(admin, 1, { displayName: 'New name' })).rejects.toBeInstanceOf(BadRequestException);
    await expect(make({ ...buyer, username: 'deleted-7-abc' }).service.updateProfile(admin, 7, { displayName: 'New name' })).rejects.toBeInstanceOf(NotFoundException);
    await expect(make({ ...buyer, role: 'admin' }).service.updateProfile(mod, 7, { displayName: 'New name' })).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('normalises a new mobile, clears its verification and audits the change', async () => {
    const { service, users, audit } = make();
    await expect(service.updateProfile(mod, 7, { phone: '050 123 4567' })).resolves.toEqual({ id: 7, changed: ['phone', 'phoneVerified'] });
    expect(users.update).toHaveBeenCalledWith({ id: 7 }, { phone: '+971501234567', phoneVerified: false });
    expect(audit.create).toHaveBeenCalledWith(expect.objectContaining({ action: 'user.edit', recordId: 7 }));
  });

  it('rejects an email used by another account', async () => {
    await expect(make(buyer, 1).service.updateProfile(admin, 7, { email: 'Other@x.ae' })).rejects.toBeInstanceOf(ConflictException);
    await expect(make().service.updateProfile(admin, 7, { email: 'not-an-email' })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('keeps password reset and delete for admins, and requires DELETE', async () => {
    await expect(make().service.resetPassword(mod, 7)).rejects.toBeInstanceOf(ForbiddenException);
    const { service, users } = make();
    const r = await service.resetPassword(admin, 7);
    expect(r.password).toHaveLength(16);
    expect(users.update).toHaveBeenCalledWith({ id: 7 }, { passwordHash: expect.stringMatching(/^\$2[aby]\$/) });
    await expect(make().service.deleteAccount(mod, 7, 'DELETE')).rejects.toBeInstanceOf(ForbiddenException);
    await expect(make().service.deleteAccount(admin, 7, 'delete')).rejects.toBeInstanceOf(BadRequestException);
    const d = make();
    await d.service.deleteAccount(admin, 7, 'DELETE');
    expect(d.accounts.deleteAccount).toHaveBeenCalledWith(7, 'DELETE');
  });

  it('restores only ads that were taken offline from the user page', async () => {
    const { service, listings, audit } = make();
    audit.find.mockResolvedValue([{ oldValues: { ads: [{ id: 3 }, { id: 4 }] } }]);
    listings.find.mockResolvedValue([{ id: 3 }]);
    await expect(service.setAds(admin, 7, 'restore', '')).resolves.toEqual({ id: 7, changed: 1 });
    expect(listings.find.mock.calls[0][0].where.id).toBeDefined();
    expect(listings.update).toHaveBeenCalledWith({ id: expect.anything() }, { status: 'active' });
  });

  it('suspends with a reason, holds live ads and records which', async () => {
    await expect(make().service.suspend(mod, 7, 'no')).rejects.toBeInstanceOf(BadRequestException);
    await expect(make({ ...buyer, suspendedAt: new Date() }).service.suspend(mod, 7, 'Repeated scam reports')).rejects.toBeInstanceOf(ConflictException);
    const { service, users, listings, audit } = make();
    listings.find.mockResolvedValue([{ id: 11, status: 'active' }, { id: 12, status: 'reserved' }]);
    await expect(service.suspend(mod, 7, 'Repeated scam reports')).resolves.toEqual({ id: 7, suspended: true, adsHeld: 2 });
    expect(listings.update).toHaveBeenCalledWith(expect.anything(), { status: 'on_hold' });
    expect(users.update).toHaveBeenCalledWith({ id: 7 }, { suspendedAt: expect.any(Date), suspensionReason: 'Repeated scam reports' });
    expect(audit.create).toHaveBeenCalledWith(expect.objectContaining({ action: 'user.suspend', oldValues: { ads: [{ id: 11, status: 'active' }, { id: 12, status: 'reserved' }] } }));
  });

  it('unsuspends and restores each held ad to its earlier status', async () => {
    await expect(make().service.unsuspend(mod, 7)).rejects.toBeInstanceOf(ConflictException);
    const { service, users, listings, audit } = make({ ...buyer, suspendedAt: new Date(), suspensionReason: 'x' });
    audit.findOne.mockResolvedValue({ oldValues: { ads: [{ id: 11, status: 'active' }, { id: 12, status: 'reserved' }, { id: 13, status: 'active' }] } });
    listings.find.mockResolvedValue([{ id: 11 }, { id: 12 }]); // 13 was changed meanwhile
    await expect(service.unsuspend(mod, 7)).resolves.toEqual({ id: 7, suspended: false, adsRestored: 2 });
    const calls = listings.update.mock.calls.map((c: any[]) => [c[0].id._value, c[1].status]);
    expect(calls).toEqual([[[11], 'active'], [[12], 'reserved']]);
    expect(users.update).toHaveBeenCalledWith({ id: 7 }, { suspendedAt: null, suspensionReason: null });
  });
});
