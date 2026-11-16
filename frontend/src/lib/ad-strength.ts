// "Ad strength" for the sell wizard: a 0–100 score with the next most useful improvements.
// Weights reflect what helps buyers find and trust an ad: photos, a specific title, details.

export interface AdDraft {
  title: string;
  description: string;
  price: string;
  category: string;
  community: string;
  photos: number;
  attributes: Record<string, unknown>;
}

interface Check {
  points: number;
  ok: boolean;
  tip: string;
}

const has = (v: unknown) =>
  typeof v === 'string' ? v.trim() !== '' : typeof v === 'number' ? Number.isFinite(v) : typeof v === 'boolean' || (v !== undefined && v !== null && typeof v === 'object');

const VERTICAL_FIELDS: Record<string, [string, string][]> = {
  motors: [['make', 'Add the make'], ['model', 'Add the model'], ['year', 'Add the year'], ['mileage', 'Add the mileage']],
  property: [['purpose', 'Say if it is for rent or sale'], ['propertyType', 'Add the property type'], ['bedrooms', 'Add the number of bedrooms'], ['sizeSqft', 'Add the size in sq ft']],
};

export function adStrength(d: AdDraft): { score: number; label: 'Weak' | 'Fair' | 'Good' | 'Great'; tips: string[] } {
  const title = d.title.trim();
  const desc = d.description.trim();
  const checks: Check[] = [
    { points: 15, ok: d.photos >= 1, tip: 'Add at least one photo; ads without photos get far fewer views' },
    { points: 10, ok: d.photos >= 3, tip: 'Add 3 or more photos from different angles' },
    { points: 5, ok: d.photos >= 5, tip: 'Add 5 photos to show every side and any flaws' },
    { points: 10, ok: title.length >= 15, tip: 'Make the title more specific, e.g. brand, model and size' },
    { points: 5, ok: /\d/.test(title), tip: 'Put a key number in the title: year, storage, size or bedrooms' },
    { points: 10, ok: desc.length >= 60, tip: 'Write a few lines on condition and what is included' },
    { points: 10, ok: desc.length >= 200, tip: 'Add more detail: age, reason for selling, any defects' },
    { points: 10, ok: has(d.price) && Number(d.price) > 0, tip: 'Set a price; ads with a price get more replies' },
    { points: 5, ok: has(d.community), tip: 'Add your area so nearby buyers find you' },
  ];
  const fields = VERTICAL_FIELDS[d.category] ?? [];
  const per = fields.length ? 20 / fields.length : 0;
  for (const [key, tip] of fields) checks.push({ points: per, ok: has(d.attributes[key]), tip });
  if (!fields.length) checks.push({ points: 10, ok: has(d.category), tip: 'Choose a category' });

  const total = checks.reduce((n, c) => n + c.points, 0);
  const got = checks.reduce((n, c) => n + (c.ok ? c.points : 0), 0);
  const score = Math.round((got / total) * 100);
  const label = score >= 85 ? 'Great' : score >= 65 ? 'Good' : score >= 40 ? 'Fair' : 'Weak';
  const tips = checks.filter((c) => !c.ok).sort((a, b) => b.points - a.points).slice(0, 3).map((c) => c.tip);
  return { score, label, tips };
}
