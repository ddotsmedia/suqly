import { cleanHomepage, HOMEPAGE_DEFAULTS, safeHref } from './homepage-settings';

describe('homepage settings', () => {
  it('falls back to defaults', () => {
    expect(cleanHomepage(undefined)).toEqual(HOMEPAGE_DEFAULTS);
    expect(cleanHomepage({ hero: { title: '   ' } }).hero.title).toBe(HOMEPAGE_DEFAULTS.hero.title);
  });
  it('cleans text, links and section switches', () => {
    const s = cleanHomepage({
      banner: { enabled: true, text: ' Ramadan  deals\nthis week ', linkText: 'See deals', href: 'javascript:alert(1)', tone: 'neon' },
      hero: { popular: ['Car', '', 'x'.repeat(50), 1] },
      sections: { tools: false, fresh: 'yes' },
    });
    expect(s.banner).toEqual({ enabled: true, text: 'Ramadan deals this week', linkText: 'See deals', href: '', tone: 'info' });
    expect(s.hero.popular).toEqual(['Car', 'x'.repeat(30)]);
    expect(s.sections.tools).toBe(false);
    expect(s.sections.fresh).toBe(false);
    expect(s.sections.categories).toBe(true);
  });
  it('allows only site paths and https links', () => {
    expect(safeHref('/deals?emirate=dubai')).toBe('/deals?emirate=dubai');
    expect(safeHref('https://wa.me/971500000000')).toBe('https://wa.me/971500000000');
    expect(safeHref('//evil.com')).toBe('');
    expect(safeHref('http://x.com')).toBe('');
    expect(cleanHomepage({ banner: { enabled: true, text: '' } }).banner.enabled).toBe(false);
  });
});
