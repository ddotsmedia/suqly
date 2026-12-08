// Client-side checks that mirror the backend limits in ImageUploadService and ListingsService,
// so sellers see problems before anything is uploaded.

export const PHOTO_LIMITS = {
  maxCount: 5, // matches LISTING_IMAGES_MAX in the backend
  maxBytes: 25 * 1024 * 1024, // the server resizes anything up to this (PHOTO_UPLOAD_MAX_BYTES)
  maxOriginalBytes: 30 * 1024 * 1024, // what a seller can pick from their phone
  minWidth: 400,
  minHeight: 300,
  types: ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'],
};

export const TITLE_MIN = 5;
export const TITLE_MAX = 200;
export const DESCRIPTION_MAX = 5000;

export function photoProblem(file: { type: string; size: number; name: string }): string | null {
  if (file.type && !PHOTO_LIMITS.types.includes(file.type)) return `${file.name}: use a JPEG, PNG, WebP or iPhone (HEIC) photo.`;
  if (file.size > PHOTO_LIMITS.maxOriginalBytes) return `${file.name}: this file is too large (over 30 MB).`;
  return null;
}

export function dimensionProblem(name: string, width: number, height: number): string | null {
  if (!width || !height) return `${name}: this photo could not be opened. Try a JPEG or PNG.`;
  if (width < PHOTO_LIMITS.minWidth || height < PHOTO_LIMITS.minHeight) {
    return `${name}: photos must be at least ${PHOTO_LIMITS.minWidth}×${PHOTO_LIMITS.minHeight} pixels.`;
  }
  return null;
}

export interface SellDraft {
  title: string;
  category: string;
  price: string;
  description: string;
  emirate: string;
}

// Returns the first problem for a wizard step, or null when the step can be left.
export function stepProblem(step: 1 | 2 | 3, d: SellDraft): string | null {
  if (step === 1) {
    if (!d.category) return 'Choose a category.';
    const t = d.title.trim();
    if (t.length < TITLE_MIN) return `Add a title of at least ${TITLE_MIN} characters.`;
    if (t.length > TITLE_MAX) return `Keep the title under ${TITLE_MAX} characters.`;
  }
  if (step === 2) {
    if (d.price.trim() === '') return 'Add a price in AED.';
    const n = Number(d.price);
    if (!Number.isFinite(n) || n < 0) return 'Enter a price of 0 or more.';
    if (d.description.length > DESCRIPTION_MAX) return `Keep the description under ${DESCRIPTION_MAX} characters.`;
  }
  if (step === 3 && !d.emirate) return 'Choose an emirate.';
  return null;
}
