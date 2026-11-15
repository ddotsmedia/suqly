import { offerMessage, offerSuggestions, parseOffer, readOfferInput } from '@/lib/offers';

describe('offer suggestions', () => {
  it('rounds to a sensible step for the price', () => {
    expect(offerSuggestions(3200)).toEqual([3050, 2900, 2700]);
    expect(offerSuggestions(450)).toEqual([430, 410, 380]);
    expect(offerSuggestions(85000)).toEqual([81000, 76500, 72500]);
  });
  it('never suggests the asking price or more, and skips duplicates', () => {
    expect(offerSuggestions(10)).toEqual([9]);
    expect(offerSuggestions(1)).toEqual([]);
  });
  it('returns nothing without a usable price', () => {
    expect(offerSuggestions(null)).toEqual([]);
    expect(offerSuggestions(0)).toEqual([]);
    expect(offerSuggestions('abc')).toEqual([]);
  });
});

describe('offer messages', () => {
  it('round-trips the amount', () => {
    const msg = offerMessage(2900, 'iPhone 14 Pro');
    expect(msg).toBe('Offer: AED 2,900 for "iPhone 14 Pro". Would you accept this price?');
    expect(parseOffer(msg)).toBe(2900);
  });
  it('ignores ordinary messages', () => {
    expect(parseOffer('Is this still available?')).toBeNull();
    expect(parseOffer('Offer: AED abc')).toBeNull();
  });
});

describe('typed offers', () => {
  it('accepts amounts below the asking price', () => {
    expect(readOfferInput('2,750', 3200)).toEqual({ amount: 2750 });
  });
  it('rejects empty, invalid and full-price offers', () => {
    expect(readOfferInput('', 3200).error).toMatch(/Enter an amount/);
    expect(readOfferInput('-5', 3200).error).toMatch(/Enter an amount/);
    expect(readOfferInput('3200', 3200).error).toMatch(/below the asking price/);
  });
});
