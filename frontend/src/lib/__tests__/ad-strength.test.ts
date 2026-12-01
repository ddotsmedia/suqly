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

describe('adStrength for jobs', () => {
  const job = { title: 'Driver', description: '', price: '', category: 'jobs', community: '', photos: 0, attributes: {} };

  it('gives job tips, not selling tips', () => {
    const r = adStrength(job);
    const all = r.tips.join(' ');
    expect(all).toMatch(/salary/i);
    expect(all).not.toMatch(/brand|defects|reason for selling|angles/i);
  });

  it('a complete job ad scores Great without photos', () => {
    const r = adStrength({
      ...job, title: 'Delivery driver with bike licence', description: 'x'.repeat(260), price: '3500', community: 'Al Quoz', photos: 0,
      attributes: { company: 'Acme', sector: 'driving', jobType: 'full_time', experience: 'junior', visa: true },
    });
    expect(r.label).toBe('Great');
  });
});

describe('sellCopy', () => {
  it('uses job wording for jobs and goods wording otherwise', async () => {
    const { sellCopy } = await import('../sell-copy');
    expect(sellCopy('jobs').titlePlaceholder).not.toMatch(/iPhone/);
    expect(sellCopy('jobs').tipsTitle).toMatch(/applicants/);
    expect(sellCopy('goods').titlePlaceholder).toMatch(/iPhone/);
  });
});

describe('ad strength photo quality', () => {
  const base = { title: 'iPhone 15 Pro 256GB blue', description: 'x'.repeat(250), price: '3000', category: 'electronics', community: 'Al Nahda', photos: 5, attributes: {} };
  it('asks to retake photos the browser marked', () => {
    const r = adStrength({ ...base, photoIssues: 2 });
    expect(r.tips).toContain('Retake the 2 photos marked blurry, dark or too bright');
    expect(r.score).toBeLessThan(adStrength({ ...base, photoIssues: 0 }).score);
  });
  it('does not change the score before photos are checked', () => {
    expect(adStrength(base).tips.join()).not.toMatch(/Retake/);
  });
});
