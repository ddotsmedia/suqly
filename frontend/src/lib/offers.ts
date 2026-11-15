// "Make an offer" is sent as an ordinary chat message in a fixed format, so it needs
// no new database columns. parseOffer() recognises that format to style it in the thread.

const OFFER_PREFIX = 'Offer: AED ';

function step(price: number): number {
  if (price < 100) return 1;
  if (price < 1000) return 10;
  if (price < 10000) return 50;
  if (price < 100000) return 500;
  return 5000;
}

// Rounded offers at 5%, 10% and 15% below the asking price, highest first, no duplicates.
export function offerSuggestions(price: number | string | null | undefined): number[] {
  const p = Number(price);
  if (!Number.isFinite(p) || p <= 0) return [];
  const s = step(p);
  const out: number[] = [];
  for (const pct of [0.95, 0.9, 0.85]) {
    const v = Math.max(s, Math.round((p * pct) / s) * s);
    if (v < p && !out.includes(v)) out.push(v);
  }
  return out;
}

export function formatAed(amount: number): string {
  return Math.round(amount).toLocaleString('en-US');
}

export function offerMessage(amount: number, title: string): string {
  return `${OFFER_PREFIX}${formatAed(amount)} for "${title}". Would you accept this price?`;
}

// Returns the offered amount when a message is an offer, else null.
export function parseOffer(content: string): number | null {
  if (!content.startsWith(OFFER_PREFIX)) return null;
  const m = content.slice(OFFER_PREFIX.length).match(/^([\d,]+)/);
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
}

// Validates a typed offer; returns the amount or an error message.
export function readOfferInput(raw: string, asking: number | string | null | undefined): { amount?: number; error?: string } {
  const n = Number(raw.replace(/[,\s]/g, ''));
  if (!raw.trim() || !Number.isFinite(n) || n <= 0) return { error: 'Enter an amount in AED.' };
  const p = Number(asking);
  if (Number.isFinite(p) && p > 0 && n >= p) return { error: 'An offer should be below the asking price. Chat with the seller to buy at the full price.' };
  return { amount: Math.round(n) };
}
