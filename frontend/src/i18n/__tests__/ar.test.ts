import { attributeRowsAr, arabicPathFor, englishPathFor, priceAr, timeAgoAr, AR } from '../ar';

describe('Arabic helpers', () => {
  it('formats prices with units and no-price labels', () => {
    expect(priceAr({ price: 1500, category: 'goods' })).toBe('1,500 د.إ');
    expect(priceAr({ price: 4000, category: 'jobs' })).toBe('4,000 د.إ / شهرياً');
    expect(priceAr({ price: 60000, category: 'property', attributes: { purpose: 'rent' } })).toBe('60,000 د.إ / سنوياً');
    expect(priceAr({ price: 0, category: 'goods' })).toBe(AR.free);
    expect(priceAr({ price: 0, category: 'services', attributes: { priceUnit: 'quote' } })).toBe(AR.onQuote);
    expect(priceAr({ price: null, category: 'jobs' })).toBe(AR.salaryOnRequest);
  });
  it('uses Arabic dual and plural forms', () => {
    const now = Date.parse('2026-11-22T12:00:00Z');
    expect(timeAgoAr('2026-11-22T10:00:00Z', now)).toBe('منذ ساعتين');
    expect(timeAgoAr('2026-11-19T12:00:00Z', now)).toBe('منذ 3 أيام');
    expect(AR.results(2)).toBe('إعلانان');
    expect(AR.results(25)).toBe('25 إعلان');
  });
  it('maps paths both ways only where an Arabic page exists', () => {
    expect(arabicPathFor('/')).toBe('/ar');
    expect(arabicPathFor('/categories/motors')).toBe('/ar/categories/motors');
    expect(arabicPathFor('/listings/5')).toBe('/ar/listings/5');
    expect(arabicPathFor('/listings/5/edit')).toBeNull();
    expect(englishPathFor('/ar/emirates/dubai')).toBe('/emirates/dubai');
    expect(englishPathFor('/ar')).toBe('/');
    expect(englishPathFor('/ar/search')).toBe('/listings');
    expect(arabicPathFor('/listings')).toBe('/ar/search');
  });
});

describe('attributeRowsAr', () => {
  it('translates labels and values', () => {
    expect(attributeRowsAr('motors', { make: 'Toyota', year: 2021, mileage: 45000, transmission: 'automatic' })).toEqual([
      ['الشركة المصنعة', 'Toyota'], ['سنة الصنع', '2021'], ['المسافة المقطوعة', '45,000 كم'], ['ناقل الحركة', 'أوتوماتيك'],
    ]);
    expect(attributeRowsAr('property', { bedrooms: 0, furnished: true })).toEqual([['غرف النوم', 'استوديو'], ['الأثاث', 'مفروشة']]);
    expect(attributeRowsAr('goods', { make: 'x' })).toEqual([]);
  });
});
