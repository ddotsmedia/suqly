import { landingKey, toCounts } from './landing-counts.service';

describe('landing counts', () => {
  it('normalises keys', () => {
    expect(landingKey(' Toyota ', 'dubai')).toBe('toyota|dubai');
    expect(landingKey('rent', 'abudhabi', 'Villa')).toBe('rent|abudhabi|villa');
  });

  it('merges rows that normalise to the same key and drops incomplete ones', () => {
    expect(
      toCounts(
        [
          { k1: 'toyota', k2: 'dubai', count: '9' },
          { k1: 'Toyota ', k2: 'dubai', count: 1 },
          { k1: null, k2: 'dubai', count: 4 },
        ],
        false,
      ),
    ).toEqual({ 'toyota|dubai': 10 });
    expect(toCounts([{ k1: 'rent', k2: 'dubai', k3: null, count: 2 }, { k1: 'rent', k2: 'dubai', k3: 'apartment', count: 16 }], true)).toEqual({
      'rent|dubai|apartment': 16,
    });
  });
});
