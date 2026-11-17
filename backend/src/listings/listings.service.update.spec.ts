import { ForbiddenException } from '@nestjs/common';
import { ListingsService } from './listings.service';

describe('ListingsService.update', () => {
  const listing = { id: 5, userId: 1, title: 'Old', status: 'active' };
  const repo = { update: jest.fn(), findOne: jest.fn() };
  const service = Object.create(ListingsService.prototype) as any;
  service.listingsRepository = repo;
  service.findById = jest.fn(async () => ({ ...listing }));
  service.generateSlug = (t: string) => t.toLowerCase().replace(/\s+/g, '-');
  service.priceHistoryRepository = { create: jest.fn((d) => d), save: jest.fn() };
  service.moderationService = { autoFlagListing: jest.fn(async () => undefined) };

  beforeEach(() => jest.clearAllMocks());

  it('refuses edits from a non-owner', async () => {
    await expect(service.update(5, 2, { title: 'x' })).rejects.toBeInstanceOf(ForbiddenException);
    expect(repo.update).not.toHaveBeenCalled();
  });

  it('ignores ownership and status fields from the request', async () => {
    await service.update(5, 1, { price: 900, userId: 2, status: 'active', slug: 'hack', createdAt: 'x' });
    expect(repo.update).toHaveBeenCalledWith(5, { price: 900 });
  });

  it('regenerates the slug when the title changes', async () => {
    await service.update(5, 1, { title: 'New Title' });
    expect(repo.update).toHaveBeenCalledWith(5, { title: 'New Title', slug: 'new-title' });
  });
});

describe('ListingsService.create', () => {
  const repo = { create: jest.fn((d) => d), save: jest.fn(async (d) => ({ id: 9, ...d })) };
  const service = Object.create(ListingsService.prototype) as any;
  service.listingsRepository = repo;
  service.usersService = { findById: jest.fn(async () => ({ id: 1 })) };
  service.generateSlug = (t: string) => t.toLowerCase().replace(/\s+/g, '-');
  service.moderationService = { autoFlagListing: jest.fn(async () => undefined) };
  service.findById = jest.fn(async (id: number) => ({ id }));
  service.checkForDuplicates = jest.fn(async () => ({ isDuplicate: false }));

  it('rejects an unknown emirate with a 400 instead of a database error', async () => {
    await expect(service.create(1, { title: 'Toyota Camry 2020', category: 'motors', emirate: 'abu-dhabi' })).rejects.toThrow('Invalid emirate');
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('ignores server-controlled fields and keeps only valid category details', async () => {
    await service.create(1, {
      title: 'Toyota Corolla', category: 'motors', emirate: 'dubai', price: 42000,
      viewCount: 99999, status: 'active', publishedAt: '2020-01-01', latitude: 1, userId: 2, slug: 'x',
      attributes: { make: 'Toyota', year: 2019, injected: 'nope' },
    });
    const saved = repo.create.mock.calls[0][0];
    expect(saved).toMatchObject({ title: 'Toyota Corolla', userId: 1, status: 'draft', slug: 'toyota-corolla', attributes: { make: 'Toyota', year: 2019 } });
    for (const k of ['viewCount', 'publishedAt', 'latitude']) expect(saved).not.toHaveProperty(k);
    expect(saved.attributes).not.toHaveProperty('injected');
  });
});
