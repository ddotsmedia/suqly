import { langAttrs, textLang } from '../text-lang';

describe('textLang', () => {
  it('tags Arabic and English text', () => {
    expect(textLang('ثلاجة سامسونج بحالة ممتازة')).toBe('ar');
    expect(textLang('Samsung fridge, excellent condition')).toBe('en');
    expect(textLang('آيفون 15 برو ماكس iPhone')).toBe('ar');
    expect(textLang('iPhone 15 Pro آيفون')).toBe('en');
  });
  it('returns null when there is too little text', () => {
    expect(textLang('')).toBeNull();
    expect(textLang('123 456')).toBeNull();
    expect(textLang(undefined)).toBeNull();
  });
  it('gives direction attributes', () => {
    expect(langAttrs('سيارة للبيع')).toEqual({ lang: 'ar', dir: 'rtl' });
    expect(langAttrs('Car for sale')).toEqual({ lang: 'en', dir: 'ltr' });
    expect(langAttrs('')).toEqual({ dir: 'auto' });
  });
});
