import fs from 'fs';
import path from 'path';
import { BODY_SLUGS, bodySeo, CATEGORY_SEO, categorySeo, communitySeo, makeAreaSeo, PAGE_KEYWORDS, POPULAR_SEARCHES, PROPERTY_AREA_PARAMS, PROPERTY_TYPE_AREA_PARAMS, propertyAreaSeo, propertyTypeAreaSeo } from '@/lib/seo-keywords';
import { CAR_MAKES } from '@/lib/verticals';
import { DUBAI_COMMUNITIES, landingIndexable } from '@/lib/site';
import { CATEGORIES, EMIRATES } from '@/lib/site';

const APP = path.join(__dirname, '..', '..', 'app');
function routeExists(href: string): boolean {
  const segments = href.split(/[?#]/)[0].split('/').filter(Boolean);
  let dir = APP;
  for (const seg of segments) {
    const entries = fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory());
    const next = entries.find((e) => e.name === seg) ?? entries.find((e) => /^\[[^.]+\]$/.test(e.name));
    if (!next) return false;
    dir = path.join(dir, next.name);
  }
  return fs.existsSync(path.join(dir, 'page.tsx'));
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
      ...PROPERTY_TYPE_AREA_PARAMS.map((p) => propertyTypeAreaSeo(p.purpose, p.emirate, p.type)!.title),
      ...CAR_MAKES.flatMap((m) => EMIRATES.map((e) => makeAreaSeo(m, e.slug)!.title)),
      ...DUBAI_COMMUNITIES.map((c) => communitySeo(c.name).title),
    ];
    // The layout appends " | Suqly" (8 characters); Google shows about 60.
    for (const t of titles) expect(t.length + 8).toBeLessThanOrEqual(62);
    const descriptions = [
      ...CATEGORIES.flatMap((c) => EMIRATES.map((e) => categorySeo(c.slug).description(e.name))),
      ...PROPERTY_AREA_PARAMS.map((p) => propertyAreaSeo(p.purpose, p.emirate)!.description),
      ...BODY_SLUGS.map((t) => bodySeo(t)!.description),
      ...PROPERTY_TYPE_AREA_PARAMS.map((p) => propertyTypeAreaSeo(p.purpose, p.emirate, p.type)!.description),
      ...CAR_MAKES.flatMap((m) => EMIRATES.map((e) => makeAreaSeo(m, e.slug)!.description)),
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

  it('builds property-type pages only for sensible combinations', () => {
    expect(propertyTypeAreaSeo('rent', 'dubai', 'villa')!.title).toBe('Villas for rent in Dubai');
    expect(propertyTypeAreaSeo('rent', 'dubai', 'land')).toBeNull();
    expect(propertyTypeAreaSeo('sale', 'ajman', 'land')!.title).toBe('Land for sale in Ajman');
    expect(propertyTypeAreaSeo('lease', 'dubai', 'villa')).toBeNull();
    const keys = PROPERTY_TYPE_AREA_PARAMS.map((p) => `${p.purpose}/${p.emirate}/${p.type}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(PROPERTY_TYPE_AREA_PARAMS.length).toBe((6 * 2 + 1) * EMIRATES.length);
  });

  it('gives every information page its own keywords', () => {
    for (const [route, words] of Object.entries(PAGE_KEYWORDS)) {
      expect(routeExists(route)).toBe(true);
      expect(words.length).toBeGreaterThan(0);
    }
  });
});


describe('landing page indexing', () => {
  const counts = { motors: { 'toyota|dubai': 9, 'land rover|sharjah': 2 }, property: { 'rent|dubai|apartment': 16 } };
  it('indexes pages with ads and hides empty ones', () => {
    expect(landingIndexable(counts, 'motors', 'Toyota', 'dubai')).toBe(true);
    expect(landingIndexable(counts, 'motors', 'Land Rover', 'sharjah')).toBe(true);
    expect(landingIndexable(counts, 'motors', 'Kia', 'fujairah')).toBe(false);
    expect(landingIndexable(counts, 'property', 'rent', 'dubai', 'apartment')).toBe(true);
    expect(landingIndexable(counts, 'property', 'sale', 'ajman', 'land')).toBe(false);
  });
  it('indexes everything when counts are unavailable', () => {
    expect(landingIndexable(null, 'motors', 'Kia', 'fujairah')).toBe(true);
  });
});
