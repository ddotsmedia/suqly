import { actionsFor, summarize, tabOf, MyListing } from '@/lib/seller-dashboard';

const l = (status: string, viewCount?: number): MyListing => ({ id: 1, title: 't', status, viewCount });

describe('seller dashboard helpers', () => {
  it('groups unusual statuses under "other"', () => {
    expect(tabOf('active')).toBe('active');
    expect(tabOf('expired')).toBe('other');
    expect(tabOf('pending_review')).toBe('other');
  });

  it('counts listings per tab and totals views', () => {
    const { counts, views } = summarize([l('active', 10), l('active', 5), l('draft'), l('sold', 3), l('expired', 2)]);
    expect(counts).toEqual({ all: 5, active: 2, draft: 1, paused: 0, sold: 1, other: 1 });
    expect(views).toBe(20);
  });

  it('only offers transitions the backend allows', () => {
    expect(actionsFor('draft')).toEqual(['publish']);
    expect(actionsFor('active')).toEqual(['pause', 'reserve', 'mark-sold']);
    expect(actionsFor('reserved')).toEqual(['unreserve', 'mark-sold']);
    expect(tabOf('reserved')).toBe('active');
    expect(actionsFor('paused')).toEqual(['resume', 'mark-sold']);
    expect(actionsFor('sold')).toEqual([]);
    expect(actionsFor('expired')).toEqual([]);
  });
});
