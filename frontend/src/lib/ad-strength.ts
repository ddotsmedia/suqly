// "Ad strength" for the sell wizard: a 0–100 score with the next most useful improvements.
// Weights reflect what helps buyers find and trust an ad: photos, a specific title, details.

export interface AdDraft {
  title: string;
  description: string;
  price: string;
  category: string;
  community: string;
  photos: number;
  photoIssues?: number; // photos the browser check found blurry, dark or too bright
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
  jobs: [['sector', 'Choose the sector'], ['jobType', 'Say if it is full time, part time or contract'], ['experience', 'Say how much experience is needed'], ['visa', 'Say whether a visa is provided']],
  services: [['serviceType', 'Choose the type of service'], ['priceUnit', 'Say how you charge'], ['areas', 'Add the areas you cover']],
  property: [['purpose', 'Say if it is for rent or sale'], ['propertyType', 'Add the property type'], ['bedrooms', 'Add the number of bedrooms'], ['sizeSqft', 'Add the size in sq ft']],
};

export function adStrength(d: AdDraft): { score: number; label: 'Weak' | 'Fair' | 'Good' | 'Great'; tips: string[] } {
  const title = d.title.trim();
  const desc = d.description.trim();
  const checks: Check[] = d.category === 'jobs' ? jobChecks(d, title, desc) : [
    { points: 15, ok: d.photos >= 1, tip: 'Add at least one photo; ads without photos get far fewer views' },
    { points: 10, ok: d.photos >= 3, tip: 'Add 3 or more photos from different angles' },
    { points: 5, ok: d.photos >= 5, tip: 'Add 5 photos to show every side and any flaws' },
    { points: 10, ok: title.length >= 15, tip: d.category === 'services' ? 'Make the title more specific: the service and the areas you cover' : 'Make the title more specific, e.g. brand, model and size' },
    ...(d.category === 'services' ? [] : [{ points: 5, ok: /\d/.test(title), tip: 'Put a key number in the title: year, storage, size or bedrooms' }]),
    { points: 10, ok: desc.length >= 60, tip: d.category === 'services' ? 'Describe what you do and what is included' : 'Write a few lines on condition and what is included' },
    { points: 10, ok: desc.length >= 200, tip: d.category === 'services' ? 'Add more detail: timings, experience, guarantees' : 'Add more detail: age, reason for selling, any defects' },
    { points: 10, ok: has(d.price) && Number(d.price) > 0, tip: 'Set a price; ads with a price get more replies' },
    { points: 5, ok: has(d.community), tip: 'Add your area so nearby buyers find you' },
  ];
  // Only scored once photos have been checked, so existing drafts keep their score.
  if (d.photoIssues !== undefined && d.photos >= 1 && d.category !== 'jobs') {
    checks.push({ points: 10, ok: d.photoIssues === 0, tip: `Retake ${d.photoIssues === 1 ? 'the photo marked' : `the ${d.photoIssues} photos marked`} blurry, dark or too bright` });
  }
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

// Jobs: a photo or logo helps but matters less than the salary, duties and requirements.
function jobChecks(d: AdDraft, title: string, desc: string): Check[] {
  return [
    { points: 5, ok: d.photos >= 1, tip: 'Add your company logo or a photo of the workplace' },
    { points: 10, ok: title.length >= 10, tip: 'Use a clear job title, e.g. Senior sales executive' },
    { points: 10, ok: desc.length >= 80, tip: 'List the main duties and requirements' },
    { points: 10, ok: desc.length >= 250, tip: 'Add working hours, benefits and how to apply' },
    { points: 15, ok: has(d.price) && Number(d.price) > 0, tip: 'Show the monthly salary; jobs with a salary get more applicants' },
    { points: 5, ok: has(d.community), tip: 'Add the area so nearby candidates find the job' },
    { points: 5, ok: has(d.attributes.company), tip: 'Add the company name' },
  ];
}
