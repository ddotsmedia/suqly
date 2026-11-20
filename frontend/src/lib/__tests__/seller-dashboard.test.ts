import { actionsFor, bumpWait, summarize, tabOf, MyListing } from '@/lib/seller-dashboard';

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
    expect(actionsFor('active')).toEqual(['bump', 'pause', 'reserve', 'mark-sold']);
    expect(actionsFor('reserved')).toEqual(['unreserve', 'mark-sold']);
    expect(tabOf('reserved')).toBe('active');
    expect(actionsFor('paused')).toEqual(['resume', 'mark-sold']);
    expect(actionsFor('sold')).toEqual([]);
    expect(actionsFor('expired')).toEqual(['renew']); // ended ads can be renewed for free
    const soon = new Date(Date.now() + 3 * 86_400_000).toISOString();
    expect(actionsFor('active', soon)[0]).toBe('renew');
    expect(actionsFor('active', new Date(Date.now() + 60 * 86_400_000).toISOString())).not.toContain('renew');
  });
});


describe('bumpWait', () => {
  const now = Date.parse('2026-11-16T10:00:00Z');
  it('counts whole days until the next bump', () => {
    expect(bumpWait(null, now)).toBe(0);
    expect(bumpWait('2026-11-01T00:00:00Z', now)).toBe(0);
    expect(bumpWait('2026-11-16T09:00:00Z', now)).toBe(7);
    expect(bumpWait('2026-11-12T10:00:00Z', now)).toBe(3);
  });
});
