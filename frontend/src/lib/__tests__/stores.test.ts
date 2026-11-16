import { categoryCounts, initials } from '@/lib/stores';

describe('stores helpers', () => {
  it('makes initials', () => {
    expect(initials('Marina Motors LLC')).toBe('MM');
    expect(initials('  ')).toBe('S');
    expect(initials('ahmed')).toBe('A');
  });
  it('counts categories, most first', () => {
    expect(categoryCounts([{ category: 'goods' }, { category: 'motors' }, { category: 'motors' }, {}])).toEqual([
      { slug: 'motors', count: 2 },
      { slug: 'goods', count: 1 },
    ]);
  });
});
