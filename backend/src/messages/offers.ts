// "Make an offer" sends an ordinary chat message in a fixed format (see frontend lib/offers.ts).
// These helpers find and summarise those messages; no extra tables are involved.

export const OFFER_PREFIX = 'Offer: AED ';

export function parseOfferAmount(content: string): number | null {
  if (typeof content !== 'string' || !content.startsWith(OFFER_PREFIX)) return null;
  const m = content.slice(OFFER_PREFIX.length).match(/^([\d,]+)/);
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
}

export interface OfferMessage {
  id: number;
  listingId: number;
  senderId: number;
  recipientId: number;
  content: string;
  createdAt: Date;
  listing?: {
    id: number; title: string; price: number | string | null; currency?: string; status?: string;
    images?: { thumbnailUrl?: string; fullUrl?: string; imageUrl?: string }[];
  } | null;
  sender?: { id: number; displayName?: string | null } | null;
  recipient?: { id: number; displayName?: string | null } | null;
}

export interface OfferSummary {
  id: number;
  direction: 'sent' | 'received';
  amount: number;
  askingPrice: number | null;
  createdAt: Date;
  offersInThread: number;
  listing: { id: number; title: string; currency: string; status: string; image: string | null } | null;
  otherUser: { id: number; displayName: string };
}

// Latest offer per listing and counterpart, newest first, with how many offers that thread had.
export function summariseOffers(userId: number, messages: OfferMessage[]): OfferSummary[] {
  const byThread = new Map<string, OfferSummary>();
  const sorted = [...messages].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  for (const m of sorted) {
    const amount = parseOfferAmount(m.content);
    if (amount === null) continue;
    const sent = Number(m.senderId) === Number(userId);
    const otherId = Number(sent ? m.recipientId : m.senderId);
    const key = `${m.listingId}:${otherId}`;
    const existing = byThread.get(key);
    if (existing) {
      existing.offersInThread++;
      continue;
    }
    const other = sent ? m.recipient : m.sender;
    const img = m.listing?.images?.[0];
    byThread.set(key, {
      id: Number(m.id),
      direction: sent ? 'sent' : 'received',
      amount,
      askingPrice: m.listing?.price === null || m.listing?.price === undefined ? null : Number(m.listing.price),
      createdAt: m.createdAt,
      offersInThread: 1,
      listing: m.listing
        ? {
            id: Number(m.listing.id),
            title: m.listing.title,
            currency: m.listing.currency || 'AED',
            status: m.listing.status || 'active',
            image: img?.thumbnailUrl || img?.fullUrl || img?.imageUrl || null,
          }
        : null,
      otherUser: { id: otherId, displayName: other?.displayName || 'Suqly user' },
    });
  }
  return [...byThread.values()];
}
