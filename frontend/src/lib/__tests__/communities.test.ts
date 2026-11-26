import { AREA_INFO } from '../area-guides';
import { COMMUNITIES, communitiesFor, findCommunity } from '../site';

describe('area guides', () => {
  it('has a guide text for every area and unique slugs', () => {
    expect(new Set(COMMUNITIES.map((c) => c.slug)).size).toBe(COMMUNITIES.length);
    for (const c of COMMUNITIES) expect(AREA_INFO[c.slug]?.summary).toBeTruthy();
  });
  it('lists areas per emirate', () => {
    expect(communitiesFor('sharjah')).toContain('Al Nahda');
    expect(communitiesFor('dubai')).toHaveLength(10);
    expect(communitiesFor('fujairah')).toEqual([]);
    expect(findCommunity('yas-island')?.emirate).toBe('abudhabi');
  });
});
