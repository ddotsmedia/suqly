import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ListingsService } from './listings.service';
import { Listing } from './listing.entity';
import { ListingImage } from './listing-image.entity';
import { ListingPriceHistory } from './listing-price-history.entity';
import { UsersService } from '../users/users.service';
import { ImageCompressionService } from './image-compression.service';
import { ModerationService } from '../moderation/moderation.service';

// Records every query-builder call so the browse filters can be checked without a database.
function recordingQb() {
  const calls: { fn: string; args: any[] }[] = [];
  const qb: any = {};
  for (const fn of ['leftJoinAndSelect', 'where', 'andWhere', 'orderBy', 'addOrderBy', 'skip', 'take']) {
    qb[fn] = (...args: any[]) => {
      calls.push({ fn, args });
      return qb;
    };
  }
  qb.getCount = async () => 45;
  qb.getMany = async () => [{ id: 1 }];
  return { qb, calls };
}

describe('ListingsService.findAll browse filters', () => {
  let service: ListingsService;
  let rec: ReturnType<typeof recordingQb>;
  const where = () => rec.calls.filter((c) => c.fn === 'andWhere');
  const order = () => rec.calls.filter((c) => c.fn === 'orderBy' || c.fn === 'addOrderBy').map((c) => c.args);

  beforeEach(async () => {
    rec = recordingQb();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ListingsService,
        { provide: getRepositoryToken(Listing), useValue: { createQueryBuilder: () => rec.qb } },
        { provide: getRepositoryToken(ListingImage), useValue: {} },
        { provide: getRepositoryToken(ListingPriceHistory), useValue: { query: async () => [] } },
        { provide: UsersService, useValue: {} },
        { provide: ImageCompressionService, useValue: {} },
        { provide: ModerationService, useValue: {} },
      ],
    }).compile();
    service = moduleRef.get(ListingsService);
  });

  it('defaults to newest first with a stable tiebreak and returns paging info', async () => {
    const res = await service.findAll({}, 2, 20);
    expect(order()).toEqual([
      ['listing.publishedAt', 'DESC', 'NULLS LAST'],
      ['listing.id', 'DESC'],
    ]);
    expect(rec.calls).toContainEqual({ fn: 'skip', args: [20] });
    expect(res).toMatchObject({ total: 45, page: 2, limit: 20, pages: 3 });
  });

  it.each([
    ['price-asc', 'ASC'],
    ['price-desc', 'DESC'],
  ])('sorts by price for %s', async (sort, dir) => {
    await service.findAll({ sort }, 1, 20);
    expect(order()[0]).toEqual(['listing.price', dir, 'NULLS LAST']);
  });

  it('ignores unknown sort keys instead of passing them to SQL', async () => {
    await service.findAll({ sort: 'listing.id; DROP TABLE users' }, 1, 20);
    expect(order()[0]).toEqual(['listing.publishedAt', 'DESC', 'NULLS LAST']);
  });

  it('searches title and description with escaped wildcards', async () => {
    await service.findAll({ q: '  50%_off\\ ' }, 1, 20);
    const search = where().find((c) => String(c.args[0]).includes('ILIKE'));
    expect(search?.args[0]).toBe('(listing.title ILIKE :q OR listing.description ILIKE :q)');
    expect(search?.args[1]).toEqual({ q: '%50\\%\\_off\\\\%' });
  });

  it('skips blank search and caps long search text at 100 characters', async () => {
    await service.findAll({ q: '   ' }, 1, 20);
    expect(where().some((c) => String(c.args[0]).includes('ILIKE'))).toBe(false);
    rec.calls.length = 0;
    await service.findAll({ q: 'x'.repeat(500) }, 1, 20);
    const search = where().find((c) => String(c.args[0]).includes('ILIKE'));
    expect(search?.args[1].q).toBe(`%${'x'.repeat(100)}%`);
  });

  it('filters by a known condition and ignores unknown ones', async () => {
    await service.findAll({ condition: 'like-new' }, 1, 20);
    expect(where()).toContainEqual({ fn: 'andWhere', args: ['listing.condition = :condition', { condition: 'like-new' }] });
    rec.calls.length = 0;
    await service.findAll({ condition: 'broken' }, 1, 20);
    expect(where().some((c) => String(c.args[0]).includes('condition'))).toBe(false);
  });

  it.each([
    ['24h', 24],
    ['7d', 24 * 7],
    ['30d', 24 * 30],
  ])('limits to listings published within %s', async (postedWithin, hours) => {
    const before = Date.now();
    await service.findAll({ postedWithin }, 1, 20);
    const since = where().find((c) => String(c.args[0]).includes('publishedAt'))?.args[1].since as Date;
    expect(before - since.getTime()).toBeGreaterThanOrEqual(hours * 3600 * 1000 - 50);
    expect(before - since.getTime()).toBeLessThanOrEqual(hours * 3600 * 1000 + 1000);
  });

  it('ignores an unknown posted-within value', async () => {
    await service.findAll({ postedWithin: '1y' }, 1, 20);
    expect(where().some((c) => String(c.args[0]).includes('publishedAt'))).toBe(false);
  });

  it('keeps only ads with at least one photo when asked', async () => {
    await service.findAll({ hasPhotos: true }, 1, 20);
    expect(where().some((c) => String(c.args[0]).includes('listing_images'))).toBe(true);
    rec.calls.length = 0;
    await service.findAll({ hasPhotos: 'true' }, 1, 20); // only the boolean the controller makes
    expect(where().some((c) => String(c.args[0]).includes('listing_images'))).toBe(false);
  });

  it('free keeps zero-price goods and services; price drops look at recent history', async () => {
    await service.findAll({ free: true }, 1, 20);
    expect(where().some((c) => String(c.args[0]).includes("category IN ('goods', 'services')"))).toBe(true);
    rec.calls.length = 0;
    await service.findAll({ priceDropped: true }, 1, 20);
    expect(where().some((c) => String(c.args[0]).includes('listing_price_history'))).toBe(true);
  });
});
