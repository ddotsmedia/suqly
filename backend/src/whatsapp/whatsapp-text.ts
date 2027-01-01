// Reads what a seller typed in WhatsApp: a title, and a price and emirate if they wrote them.
const EMIRATE_WORDS: Array<[RegExp, string]> = [
  [/\babu ?dhabi\b|ابو ?ظبي|أبو ?ظبي/i, 'abudhabi'],
  [/\bal ?ain\b|العين/i, 'al_ain'],
  [/\bsharjah\b|الشارقة/i, 'sharjah'],
  [/\bajman\b|عجمان/i, 'ajman'],
  [/\bras ?al ?khaimah\b|\brak\b|رأس الخيمة/i, 'ras_al_khaimah'],
  [/\bfujairah\b|الفجيرة/i, 'fujairah'],
  [/\bumm ?al ?quwain\b|\buaq\b|أم القيوين/i, 'umm_al_quwain'],
  [/\bdubai\b|دبي/i, 'dubai'],
];

const PRICE = /(?:\b(?:aed|dhs?|price)\b\s*[:=]?\s*(\d[\d,]*))|(?:(\d[\d,]*)\s*(?:aed\b|dhs?\b|dirhams?\b|درهم|د\.إ))/i;

export function parseAdText(text: string): { title: string; description: string; price: number | null; emirate: string | null } {
  const clean = text.trim().slice(0, 4000);
  const m = PRICE.exec(clean);
  const price = m ? Number((m[1] ?? m[2]).replace(/,/g, '')) : null;
  const emirate = EMIRATE_WORDS.find(([re]) => re.test(clean))?.[1] ?? null;
  const first = clean.split(/\n/)[0]?.replace(PRICE, '').replace(/\s+/g, ' ').replace(/^[\s,.\-–:]+|[\s,.\-–:]+$/g, '') ?? '';
  return {
    title: first.slice(0, 70),
    description: clean,
    price: price !== null && price <= 100_000_000 ? price : null,
    emirate,
  };
}
