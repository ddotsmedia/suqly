import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { AdminToolsService, audienceSql } from './admin-tools.service';

const admin = { id: 1, role: 'admin' };
const moderator = { id: 2, role: 'moderator' };

function repo(overrides: Record<string, any> = {}) {
  return {
    findOne: jest.fn(),
    find: jest.fn().mockResolvedValue([]),
    save: jest.fn(async (x) => x),
    create: jest.fn((x) => x),
    update: jest.fn(),
    count: jest.fn().mockResolvedValue(0),
    query: jest.fn(),
    ...overrides,
  };
}

function make() {
  const listings = repo();
  const featured = repo();
  const reports = repo();
  const notifications = repo();
  const transactions = repo();
  const audit = repo();
  const moderation = { resolveAppeal: jest.fn(async (id: number, _r: number, d: string) => ({ id, appealStatus: d })) };
  const service = new AdminToolsService(listings as any, featured as any, reports as any, notifications as any, transactions as any, audit as any, moderation as any);
  return { service, listings, featured, notifications, audit, moderation };
}

describe('audienceSql', () => {
  it('never includes deleted accounts and narrows sellers and buyers', () => {
    expect(audienceSql('all')).toContain("NOT LIKE 'deleted-%'");
    expect(audienceSql('sellers')).toContain("status IN ('active','reserved')");
    expect(audienceSql('buyers')).toContain('NOT EXISTS');
  });
});

describe('AdminToolsService', () => {
  it('only lets admins send announcements and validates the text', async () => {
    const { service } = make();
    await expect(service.announce(moderator, { audience: 'all', title: 'Hello', message: 'Hello world' })).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.announce(admin, { audience: 'everyone', title: 'Hello', message: 'Hello world' })).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.announce(admin, { audience: 'all', title: 'Hi', message: 'Hello world' })).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.announce(admin, { audience: 'user', title: 'Hello', message: 'Hello world' })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('sends to a group, logs it and reports the count', async () => {
    const { service, notifications, audit } = make();
    notifications.query.mockResolvedValue([{ count: '4' }]);
    await expect(service.announce(admin, { audience: 'sellers', title: 'Eid offers', message: 'Feature free this weekend' })).resolves.toEqual({ sent: 4 });
    expect(notifications.query.mock.calls[0][1]).toEqual(['Eid offers', 'Feature free this weekend']);
    expect(audit.create).toHaveBeenCalledWith(expect.objectContaining({ action: 'announcement.send' }));
  });

  it('reports an unknown email when sending to one person', async () => {
    const { service, notifications } = make();
    notifications.query.mockResolvedValue([]);
    await expect(service.announce(admin, { audience: 'user', email: 'No@X.ae ', title: 'Hello', message: 'Hello world' })).rejects.toBeInstanceOf(NotFoundException);
    expect(notifications.query.mock.calls[0][1][2]).toBe('no@x.ae');
  });

  it('features only live ads, for 1-90 days, and updates an existing row', async () => {
    const { service, listings, featured, notifications } = make();
    await expect(service.feature(admin, 5, 0)).rejects.toBeInstanceOf(BadRequestException);
    listings.findOne.mockResolvedValue({ id: 5, title: 'Car', status: 'paused', userId: 9 });
    await expect(service.feature(admin, 5, 7)).rejects.toBeInstanceOf(BadRequestException);
    listings.findOne.mockResolvedValue({ id: 5, title: 'Car', status: 'active', userId: 9 });
    const existing = { id: 1, listingId: 5, isActive: false, expiresAt: new Date(0) };
    featured.findOne.mockResolvedValue(existing);
    await service.feature(admin, 5, 7);
    expect(featured.create).not.toHaveBeenCalled();
    expect(featured.save).toHaveBeenCalledWith(expect.objectContaining({ id: 1, isActive: true, featuredByAdmin: true }));
    expect(notifications.create).toHaveBeenCalledWith(expect.objectContaining({ userId: 9, topic: 'featured' }));
  });

  it('requires a note to keep an appeal on hold', async () => {
    const { service, moderation } = make();
    await expect(service.decideAppeal(admin, 3, 'upheld', '')).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.decideAppeal(admin, 3, 'maybe', 'x')).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.decideAppeal(admin, 3, 'overturned', '')).resolves.toEqual({ id: 3, appealStatus: 'overturned' });
    expect(moderation.resolveAppeal).toHaveBeenCalledWith(3, 1, 'overturned', '');
  });

  it('limits bulk status changes and skips missing ads', async () => {
    const { service, listings } = make();
    await expect(service.bulkListingStatus(admin, [1], 'deleted', '')).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.bulkListingStatus(admin, [], 'paused', '')).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.bulkListingStatus(admin, Array.from({ length: 101 }, (_, i) => i + 1), 'paused', '')).rejects.toBeInstanceOf(BadRequestException);
    listings.find.mockResolvedValue([{ id: 1, status: 'active', publishedAt: new Date() }]);
    await expect(service.bulkListingStatus(admin, [1, 1, 2, 'x'], 'paused', 'spam')).resolves.toEqual({ updated: 1, missing: 1 });
    expect(listings.update).toHaveBeenCalledWith({ id: 1 }, { status: 'paused' });
  });

  it('keeps payments for admins only', async () => {
    const { service } = make();
    await expect(service.payments(moderator, {})).rejects.toBeInstanceOf(ForbiddenException);
  });
});
