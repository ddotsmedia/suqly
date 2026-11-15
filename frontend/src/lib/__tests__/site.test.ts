import { readListingsBody, timeAgo } from '@/lib/site';

describe('readListingsBody', () => {
  const items = [{ id: 1, title: 'Bike', price: 100 }, { id: 2, title: 'Desk', price: null }];

  it('reads the current API shape with pagination', () => {
    const res = { success: true, data: items, pagination: { page: 1, limit: 20, total: 45, pages: 3 } };
    expect(readListingsBody(res)).toEqual({ items, pages: 3, total: 45 });
  });

  it('reads the older nested wrapper', () => {
    expect(readListingsBody({ success: true, data: { data: items, pages: 2, total: 30 } })).toEqual({ items, pages: 2, total: 30 });
  });

  it('reads an unwrapped body', () => {
    expect(readListingsBody({ data: items, pages: 4, total: 80 })).toEqual({ items, pages: 4, total: 80 });
  });

  it('returns an empty first page for bad input', () => {
    expect(readListingsBody(null)).toEqual({ items: [], pages: 1, total: 0 });
    expect(readListingsBody({ error: 'x' })).toEqual({ items: [], pages: 1, total: 0 });
  });
});

describe('timeAgo', () => {
  const now = Date.parse('2026-11-15T12:00:00Z');
  const ago = (ms: number) => new Date(now - ms).toISOString();

  it.each([
    [30_000, 'Just now'],
    [5 * 60_000, '5 min ago'],
    [3 * 3_600_000, '3 h ago'],
    [24 * 3_600_000, '1 day ago'],
    [3 * 86_400_000, '3 days ago'],
  ])('formats %i ms ago as %s', (ms, label) => {
    expect(timeAgo(ago(ms), now)).toBe(label);
  });

  it('shows a short date after a week', () => {
    expect(timeAgo('2026-10-01T10:00:00Z', now)).toBe('1 Oct');
  });

  it('handles missing and invalid dates', () => {
    expect(timeAgo(undefined, now)).toBe('');
    expect(timeAgo('not a date', now)).toBe('');
  });
});

import { SUPPORT_WHATSAPP, supportWhatsAppUrl } from '@/lib/site';

describe('supportWhatsAppUrl', () => {
  it('links to the Suqly support number', () => {
    expect(SUPPORT_WHATSAPP.e164).toBe('+971509379212');
    expect(supportWhatsAppUrl()).toBe('https://wa.me/971509379212');
  });

  it('prefills an encoded message', () => {
    expect(supportWhatsAppUrl('Hello & help?')).toBe('https://wa.me/971509379212?text=Hello%20%26%20help%3F');
  });
});
