import { distanceKm, formatDistance, sortByDistance } from '@/lib/map-location';

describe('near me', () => {
  it('measures distances between UAE cities', () => {
    const dubai = { lat: 25.2048, lng: 55.2708 };
    const abuDhabi = { lat: 24.4539, lng: 54.3773 };
    const km = distanceKm(dubai, abuDhabi);
    expect(km).toBeGreaterThan(120);
    expect(km).toBeLessThan(130);
    expect(distanceKm(dubai, dubai)).toBe(0);
  });
  it('formats distances', () => {
    expect(formatDistance(0.04)).toBe('100 m');
    expect(formatDistance(0.45)).toBe('500 m');
    expect(formatDistance(3.26)).toBe('3.3 km');
    expect(formatDistance(42.6)).toBe('43 km');
  });
  it('sorts nearest first and puts unplaceable ads last', () => {
    const me = { lat: 25.08, lng: 55.14 }; // Dubai Marina
    const sorted = sortByDistance(
      [
        { id: 1, emirate: 'abudhabi' },
        { id: 2, latitude: 25.081, longitude: 55.141 },
        { id: 3 },
        { id: 4, emirate: 'sharjah' },
      ],
      me,
    );
    expect(sorted.map((s) => s.item.id)).toEqual([2, 4, 1, 3]);
    expect(sorted[0].exact).toBe(true);
    expect(sorted[3].km).toBeNull();
  });
});
