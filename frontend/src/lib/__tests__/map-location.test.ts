import { locate, shortPrice } from '@/lib/map-location';

describe('map location', () => {
  it('uses exact coordinates when they are inside the UAE', () => {
    expect(locate({ id: 1, latitude: '25.08', longitude: '55.14', emirate: 'dubai' })).toEqual({ position: { lat: 25.08, lng: 55.14 }, exact: true });
  });
  it('ignores coordinates outside the UAE and falls back to the area', () => {
    const r = locate({ id: 1, latitude: 0, longitude: 0, emirate: 'dubai' })!;
    expect(r.exact).toBe(false);
    expect(Math.abs(r.position.lat - 25.2048)).toBeLessThan(0.031);
  });
  it('places community listings close to the community centre, stably', () => {
    const a = locate({ id: 42, community: 'Dubai Marina', emirate: 'dubai' })!;
    const b = locate({ id: 42, community: 'dubai marina ', emirate: 'dubai' })!;
    expect(a).toEqual(b);
    expect(Math.abs(a.position.lat - 25.0805)).toBeLessThan(0.0061);
    expect(locate({ id: 43, community: 'Dubai Marina' })!.position).not.toEqual(a.position);
  });
  it('returns null when nothing is known', () => {
    expect(locate({ id: 1 })).toBeNull();
    expect(locate({ id: 1, emirate: 'mars' })).toBeNull();
  });
  it('shortens prices for map bubbles', () => {
    expect(shortPrice(950)).toBe('950');
    expect(shortPrice(62000)).toBe('62K');
    expect(shortPrice(1_250_000)).toBe('1.3M');
    expect(shortPrice(4_000_000)).toBe('4M');
    expect(shortPrice(42_000_000)).toBe('42M');
    expect(shortPrice(null)).toBe('Ask');
  });
});
