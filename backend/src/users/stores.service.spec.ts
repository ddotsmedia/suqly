import { toStoreSummary, StoreRow } from './stores.service';

const row = (o: Partial<StoreRow> = {}): StoreRow => ({
  id: '12', displayName: ' Marina Motors ', avatarUrl: null, sellerBio: 'Used cars with warranty.', profileVerified: true,
  premiumTier: 'free', role: 'seller', createdAt: new Date('2025-01-01'), listingsCount: '7', topCategory: 'motors',
  emirates: ['dubai', null as any, 'sharjah'], coverImage: 'c.jpg', ...o,
});

describe('toStoreSummary', () => {
  it('normalises raw SQL values', () => {
    expect(toStoreSummary(row())).toEqual({
      id: 12, displayName: 'Marina Motors', avatarUrl: null, bio: 'Used cars with warranty.', verified: true, premium: false,
      listingsCount: 7, topCategory: 'motors', emirates: ['dubai', 'sharjah'], coverImage: 'c.jpg', joinedAt: new Date('2025-01-01'),
    });
  });
  it('treats the free tier as not premium, but paid tiers and merchants as premium', () => {
    expect(toStoreSummary(row({ premiumTier: 'free' })).premium).toBe(false);
    expect(toStoreSummary(row({ premiumTier: 'pro' })).premium).toBe(true);
    expect(toStoreSummary(row({ premiumTier: null, role: 'merchant' })).premium).toBe(true);
  });
  it('shortens long bios and fills a missing name', () => {
    const s = toStoreSummary(row({ sellerBio: 'x'.repeat(300), displayName: '  ' }));
    expect(s.bio).toHaveLength(158);
    expect(s.displayName).toBe('Suqly store');
  });
});
