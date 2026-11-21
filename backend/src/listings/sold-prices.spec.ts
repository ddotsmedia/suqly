import { soldPrices } from './sold-prices';

function qbMock(raw: any, rows: any[]) {
  const calls: string[] = [];
  const make = () => {
    const qb: any = {};
    for (const m of ['where', 'andWhere', 'select', 'addSelect', 'orderBy', 'limit']) qb[m] = jest.fn((sql: string) => { if (typeof sql === 'string') calls.push(sql); return qb; });
    qb.getRawOne = jest.fn(async () => raw);
    qb.getRawMany = jest.fn(async () => rows);
    return qb;
  };
  return { repo: { createQueryBuilder: jest.fn(make) } as any, calls };
}

describe('soldPrices', () => {
  it('returns a range only with at least 3 sales', async () => {
    const few = qbMock({ count: '2', median: '100', p25: '90', p75: '110' }, []);
    expect((await soldPrices(few.repo, {})).median).toBeNull();
    const many = qbMock({ count: '5', median: '1499.6', p25: '1200', p75: '1800' }, [{ id: '9', title: 'iPhone 13', price: '1500', category: 'goods', emirate: 'dubai', soldAt: 'x', thumbnail: null, attributes: null }]);
    const r = await soldPrices(many.repo, {});
    expect(r).toMatchObject({ count: 5, median: 1500, low: 1200, high: 1800 });
    expect(r.items[0]).toMatchObject({ id: 9, price: 1500, attributes: {} });
  });

  it('ignores unknown categories and emirates and matches every search word', async () => {
    const m = qbMock({ count: '0' }, []);
    await soldPrices(m.repo, { category: 'jobs', emirate: "x'; drop", q: 'iphone 13%' });
    const sql = m.calls.join(' | ');
    expect(sql).not.toContain('listing.category = :category');
    expect(sql).not.toContain('listing.emirate = :emirate');
    expect(sql).toContain('listing.title ILIKE :w0');
    expect(sql).toContain('listing.title ILIKE :w1');
  });
});
