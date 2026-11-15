import { jsonLdHtml, listingImageUrls, productJsonLd } from '@/lib/seo';

describe('jsonLdHtml', () => {
  it('cannot be closed early by a listing title', () => {
    const html = jsonLdHtml({ name: '</script><script>alert(1)</script> & co' });
    expect(html).not.toMatch(/<|>|&/);
    expect(JSON.parse(html)).toEqual({ name: '</script><script>alert(1)</script> & co' });
  });
  it('escapes line and paragraph separators', () => {
    const html = jsonLdHtml({ d: 'a\u2028b\u2029c' });
    expect(html).toContain('\\u2028');
    expect(html).toContain('\\u2029');
    expect(JSON.parse(html).d).toBe('a\u2028b\u2029c');
  });
});

describe('productJsonLd', () => {
  const base = {
    title: 'iPhone 14',
    price: 3200,
    status: 'active',
    condition: 'like-new',
    user: { displayName: 'Ahmed' },
    images: [
      { fullUrl: 'https://suqly.com/api/uploads/a.jpg', thumbnailUrl: 'https://suqly.com/api/uploads/a-t.jpg' },
      { imageUrl: 'https://suqly.com/api/uploads/b.jpg' },
      { fullUrl: 'https://suqly.com/api/uploads/a.jpg' },
    ],
  };

  it('lists every full-size photo once', () => {
    expect(listingImageUrls(base)).toEqual(['https://suqly.com/api/uploads/a.jpg', 'https://suqly.com/api/uploads/b.jpg']);
  });

  it('builds an in-stock offer with condition and seller', () => {
    const p = productJsonLd(base, '/listings/7')!;
    expect(p.image).toHaveLength(2);
    expect(p.url).toBe('https://suqly.com/listings/7');
    expect(p.offers).toMatchObject({
      price: '3200',
      priceCurrency: 'AED',
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/UsedCondition',
      seller: { '@type': 'Person', name: 'Ahmed' },
    });
  });

  it('marks sold listings as sold out', () => {
    expect(productJsonLd({ ...base, status: 'sold' }, '/listings/7')!.offers.availability).toBe('https://schema.org/SoldOut');
  });

  it('is omitted without a price', () => {
    expect(productJsonLd({ ...base, price: null }, '/listings/7')).toBeNull();
    expect(productJsonLd({ ...base, price: undefined }, '/listings/7')).toBeNull();
  });
});
