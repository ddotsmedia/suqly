import { BadRequestException, NotFoundException } from '@nestjs/common';
import { dubaiToday, MovingSalesService } from './moving-sales.service';
import { safePath, slugify, TrackLinksService } from './track-links.service';
import { attributeFilterClauses, sanitizeAttributes } from '../listings/listing-attributes';

const repo = (over: Record<string, any> = {}) => ({
  findOne: jest.fn(async () => null),
  find: jest.fn(async () => []),
  create: jest.fn((v) => v),
  save: jest.fn(async (v) => v),
  increment: jest.fn(),
  delete: jest.fn(),
  ...over,
});

describe('tracking links', () => {
  it('only opens paths on this site', () => {
    expect(safePath('/jobs/walk-ins')).toBe('/jobs/walk-ins');
    for (const bad of ['//evil.com', '/\\evil.com', 'https://evil.com', 'jobs', undefined]) expect(safePath(bad)).toBe('/');
  });

  it('makes a unique code from the group name, including Arabic names', async () => {
    const taken = new Set(['abu-dhabi-jobs']);
    const links = repo({ findOne: jest.fn(async ({ where }) => (taken.has(where.code) ? {} : null)) });
    const service = new TrackLinksService(links as any, repo() as any, repo() as any);
    await expect(service.create({ name: 'Abu Dhabi Jobs' })).resolves.toMatchObject({ code: 'abu-dhabi-jobs-2' });
    await expect(service.create({ name: 'وظائف' })).resolves.toMatchObject({ code: 'g-1' });
    await expect(service.create({ name: ' ' })).rejects.toThrow(BadRequestException);
    expect(slugify('Jobs #12!')).toBe('jobs-12');
  });

  it('credits only new accounts, once', async () => {
    const links = repo({ findOne: jest.fn(async () => ({ id: 3 })) });
    const users = repo({ findOne: jest.fn(async () => ({ id: 9, createdAt: new Date(Date.now() - 72 * 3600_000) })) });
    const signups = repo();
    const old = new TrackLinksService(links as any, signups as any, users as any);
    await expect(old.claim(9, 'group')).resolves.toEqual({ claimed: false });
    users.findOne.mockResolvedValue({ id: 9, createdAt: new Date() } as any);
    await expect(old.claim(9, 'group')).resolves.toEqual({ claimed: true });
    expect(signups.save).toHaveBeenCalledWith({ userId: 9, linkId: 3 });
  });
});

describe('leaving UAE sale', () => {
  const service = (sales = repo(), users = repo()) => new MovingSalesService(sales as any, repo() as any, users as any);

  it('accepts a date within six months and a whole price', async () => {
    const sales = repo();
    await service(sales).save(5, { leavingDate: dubaiToday(), note: ' Al Nahda ', takeAllPrice: '2500' });
    expect(sales.save).toHaveBeenCalledWith(expect.objectContaining({ userId: 5, note: 'Al Nahda', takeAllPrice: 2500 }));
  });

  it.each(['2000-01-01', '2999-01-01', '2027-02-31', 'soon'])('rejects the date %s', async (leavingDate) => {
    await expect(service().save(5, { leavingDate })).rejects.toThrow(BadRequestException);
  });

  it('hides a sale after its date', async () => {
    const sales = repo({ findOne: jest.fn(async () => ({ leavingDate: '2000-01-01' })) });
    await expect(service(sales).get(5)).rejects.toThrow(NotFoundException);
  });
});

describe('rooms and bed spaces', () => {
  it('keeps the shared-housing details', () => {
    expect(sanitizeAttributes('property', { propertyType: 'bed_space', tenant: 'female', food: 'vegetarian', metro: 'Al Nahda', billsIncluded: true }))
      .toEqual({ propertyType: 'bed_space', tenant: 'female', food: 'vegetarian', metro: 'Al Nahda', billsIncluded: true });
  });

  it('filters shared homes, including ads open to anyone', () => {
    const clauses = attributeFilterClauses({ shared: 'true', tenant: 'male', metro: '100%' });
    expect(clauses.map((c) => c.params)).toEqual([{ attrShared: ['room', 'bed_space', 'partition'] }, { attrTenant: ['male', 'any'] }, { attrMetro: '%100\\%%' }]);
  });
});
