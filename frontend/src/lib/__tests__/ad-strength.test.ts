import { adStrength } from '@/lib/ad-strength';

const base = { title: '', description: '', price: '', category: '', community: '', photos: 0, attributes: {} };

describe('ad strength', () => {
  it('scores an empty draft as weak with photo advice first', () => {
    const r = adStrength(base);
    expect(r.score).toBe(0);
    expect(r.label).toBe('Weak');
    expect(r.tips[0]).toMatch(/photo/);
    expect(r.tips).toHaveLength(3);
  });

  it('scores a complete car ad as great with no tips', () => {
    const r = adStrength({
      title: 'Toyota Land Cruiser GXR 2019, GCC spec',
      description: 'One owner, full dealer service history, no accidents. '.repeat(5),
      price: '185000', category: 'motors', community: 'Al Barsha', photos: 6,
      attributes: { make: 'Toyota', model: 'Land Cruiser', year: 2019, mileage: 98000 },
    });
    expect(r.score).toBe(100);
    expect(r.label).toBe('Great');
    expect(r.tips).toEqual([]);
  });

  it('asks for the missing vertical details', () => {
    const r = adStrength({ ...base, title: '2BR in Dubai Marina, sea view', description: 'x'.repeat(250), price: '120000', category: 'property', community: 'Dubai Marina', photos: 5, attributes: { purpose: 'rent' } });
    expect(r.tips.join(' ')).toMatch(/property type|bedrooms|size/);
    expect(r.score).toBeGreaterThanOrEqual(65);
    expect(r.score).toBeLessThan(100);
  });
});
