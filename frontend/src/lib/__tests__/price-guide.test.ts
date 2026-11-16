import { aed, aedShort, groupLabel, rangeBar } from '@/lib/price-guide';

const g = (key: string, label = key) => ({ key, label, count: 3, median: 1, p25: 1, p75: 1, min: 1, max: 1 });

describe('price guide helpers', () => {
  it('formats prices', () => {
    expect(aed(72500.4)).toBe('AED 72,500');
    expect(aedShort(9500)).toBe('AED 9,500');
    expect(aedShort(72500)).toBe('AED 73K');
    expect(aedShort(1_250_000)).toBe('AED 1.3M');
    expect(aedShort(12_000_000)).toBe('AED 12M');
  });
  it('places the band and median on the min..max scale', () => {
    expect(rangeBar({ count: 5, min: 0, max: 100, p25: 25, p75: 75, median: 50 })).toEqual({ from: 25, to: 75, median: 50 });
    expect(rangeBar({ count: 3, min: 10, max: 10, p25: 10, p75: 10, median: 10 })).toEqual({ from: 0, to: 100, median: 50 });
  });
  it('labels groups', () => {
    expect(groupLabel('emirate', g('abudhabi'))).toBe('Abu Dhabi');
    expect(groupLabel('bedrooms', g('0'))).toBe('Studio');
    expect(groupLabel('bedrooms', g('2'))).toBe('2 beds');
    expect(groupLabel('bedrooms', g('5'))).toBe('5+ beds');
    expect(groupLabel('community', g('jvc', 'JVC'))).toBe('JVC');
  });
});
