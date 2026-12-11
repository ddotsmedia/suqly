import fs from 'fs';
import path from 'path';
import { BODY_SLUGS, bodySeo, CATEGORY_SEO, categorySeo, communitySeo, PAGE_KEYWORDS, POPULAR_SEARCHES, PROPERTY_AREA_PARAMS, propertyAreaSeo } from '@/lib/seo-keywords';
import { DUBAI_COMMUNITIES } from '@/lib/site';
import { CATEGORIES, EMIRATES } from '@/lib/site';

const APP = path.join(__dirname, '..', '..', 'app');
function routeExistsIn(root: string, href: string): boolean {
  const segments = href.split(/[?#]/)[0].split('/').filter(Boolean);
  let dir = root;
  for (const seg of segments) {
    const entries = fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory());
    const next = entries.find((e) => e.name === seg) ?? entries.find((e) => /^\[[^.]+\]$/.test(e.name));
    if (!next) return false;
    dir = path.join(dir, next.name);
  }
  return fs.existsSync(path.join(dir, 'page.tsx'));
}
// Route groups (app/(en), app/(ar)) are root layouts; they do not appear in the URL.
function routeExists(href: string): boolean {
  return ['(en)', '(ar)'].some((group) => routeExistsIn(path.join(APP, group), href));
}

describe('SEO keywords', () => {
  it('covers every category with intent phrases', () => {
    for (const c of CATEGORIES) {
      expect(CATEGORY_SEO[c.slug]).toBeDefined();
      expect(categorySeo(c.slug).headline('Dubai')).toContain('Dubai');
      expect(categorySeo(c.slug).keywords('Dubai').length).toBeGreaterThanOrEqual(5);
    }
    expect(categorySeo('motors').headline('Sharjah')).toBe('Used cars for sale in Sharjah');
  });

  it('keeps titles and descriptions within search-result limits', () => {
    const titles = [
      ...CATEGORIES.flatMap((c) => EMIRATES.map((e) => categorySeo(c.slug).headline(e.name))),
      ...PROPERTY_AREA_PARAMS.map((p) => propertyAreaSeo(p.purpose, p.emirate)!.title),
      ...BODY_SLUGS.map((t) => bodySeo(t)!.title),
      ...DUBAI_COMMUNITIES.map((c) => communitySeo(c.name).title),
    ];
    // The layout appends " | Suqly" (8 characters); Google shows about 60.
    for (const t of titles) expect(t.length + 8).toBeLessThanOrEqual(62);
    const descriptions = [
      ...CATEGORIES.flatMap((c) => EMIRATES.map((e) => categorySeo(c.slug).description(e.name))),
      ...PROPERTY_AREA_PARAMS.map((p) => propertyAreaSeo(p.purpose, p.emirate)!.description),
      ...BODY_SLUGS.map((t) => bodySeo(t)!.description),
      ...DUBAI_COMMUNITIES.map((c) => communitySeo(c.name).description),
    ];
    for (const d of descriptions) expect(d.length).toBeLessThanOrEqual(165);
  });

  it('builds landing pages for every emirate and body type', () => {
    expect(PROPERTY_AREA_PARAMS).toHaveLength(EMIRATES.length * 2);
    expect(propertyAreaSeo('rent', 'dubai')!.title).toBe('Apartments & villas for rent in Dubai');
    expect(propertyAreaSeo('rent', 'mars')).toBeNull();
    expect(bodySeo('suv')!.title).toContain('SUVs');
    expect(bodySeo('spaceship')).toBeNull();
    expect(BODY_SLUGS).not.toContain('other');
  });

  it('links popular searches only to pages that exist', () => {
    const broken = POPULAR_SEARCHES.filter((p) => !routeExists(p.href)).map((p) => p.href);
    expect(broken).toEqual([]);
    expect(new Set(POPULAR_SEARCHES.map((p) => p.href)).size).toBe(POPULAR_SEARCHES.length);
  });

  it('gives every information page its own keywords', () => {
    for (const [route, words] of Object.entries(PAGE_KEYWORDS)) {
      expect(routeExists(route)).toBe(true);
      expect(words.length).toBeGreaterThan(0);
    }
  });
});


