import { parseOfferAmount, summariseOffers, OfferMessage } from './offers';

const msg = (o: Partial<OfferMessage>): OfferMessage => ({
  id: 1, listingId: 10, senderId: 1, recipientId: 2, content: 'Offer: AED 2,900 for "iPhone". Would you accept this price?',
  createdAt: new Date('2026-11-10T10:00:00Z'),
  listing: { id: 10, title: 'iPhone', price: '3200.00', currency: 'AED', status: 'active', images: [{ thumbnailUrl: 't.jpg' }] },
  sender: { id: 1, displayName: 'Buyer' }, recipient: { id: 2, displayName: 'Seller' }, ...o,
});

describe('offers', () => {
  it('parses the amount from the offer format only', () => {
    expect(parseOfferAmount('Offer: AED 2,900 for "x"')).toBe(2900);
    expect(parseOfferAmount('Offer: AED abc')).toBeNull();
    expect(parseOfferAmount('Is it available?')).toBeNull();
    expect(parseOfferAmount(undefined as any)).toBeNull();
  });

  it('shows the latest offer per listing and counterpart, with direction', () => {
    const out = summariseOffers(1, [
      msg({ id: 1, createdAt: new Date('2026-11-10T10:00:00Z') }),
      msg({ id: 2, content: 'Offer: AED 3,000 for "iPhone".', createdAt: new Date('2026-11-11T10:00:00Z') }),
      msg({ id: 3, listingId: 11, senderId: 5, recipientId: 1, sender: { id: 5, displayName: 'Other buyer' }, recipient: { id: 1, displayName: 'Me' },
        listing: { id: 11, title: 'Sofa', price: null, images: [] }, createdAt: new Date('2026-11-09T10:00:00Z') }),
      msg({ id: 4, content: 'Hello' }),
    ]);
    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({ id: 2, direction: 'sent', amount: 3000, askingPrice: 3200, offersInThread: 2,
      listing: { id: 10, image: 't.jpg' }, otherUser: { id: 2, displayName: 'Seller' } });
    expect(out[1]).toMatchObject({ direction: 'received', amount: 2900, askingPrice: null, otherUser: { id: 5, displayName: 'Other buyer' } });
  });

  it('never exposes more than id and display name of the other person', () => {
    const [o] = summariseOffers(1, [msg({ recipient: { id: 2, displayName: 'Seller', email: 'x@y.z', phone: '+971' } as any })]);
    expect(Object.keys(o.otherUser).sort()).toEqual(['displayName', 'id']);
  });
});
