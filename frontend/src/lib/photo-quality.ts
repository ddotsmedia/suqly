// Free photo checks that run in the seller's browser: no upload, no server work, no API.
// They warn about blurry, dark or washed-out photos before the ad goes live.

export type PhotoIssue = 'blurry' | 'dark' | 'bright';

export const PHOTO_ISSUE_TEXT: Record<PhotoIssue, string> = {
  blurry: 'May be blurry',
  dark: 'Too dark',
  bright: 'Too bright',
};

// Analysed at this size, so results do not depend on the camera's resolution.
export const ANALYSIS_EDGE = 512;

// Tuned on sample photos at 512px: sharp photos scored 126–1277, the same photos blurred by
// 1.5px scored 9–41. The limit sits low so plain, low-detail product shots are not flagged;
// it is only a warning, never a block.
const BLUR_LIMIT = 35;
const DARK_LIMIT = 50;
const BRIGHT_LIMIT = 225;

/** Mean brightness and Laplacian variance (a standard sharpness measure) of a greyscale image. */
export function photoStats(gray: ArrayLike<number>, width: number, height: number): { mean: number; sharpness: number } {
  let sum = 0;
  for (let i = 0; i < width * height; i++) sum += gray[i];
  const mean = sum / (width * height || 1);
  let n = 0;
  let lapSum = 0;
  let lapSq = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const lap = gray[i - width] + gray[i + width] + gray[i - 1] + gray[i + 1] - 4 * gray[i];
      lapSum += lap;
      lapSq += lap * lap;
      n++;
    }
  }
  const lapMean = n ? lapSum / n : 0;
  return { mean, sharpness: n ? lapSq / n - lapMean * lapMean : 0 };
}

export function photoIssues(gray: ArrayLike<number>, width: number, height: number): PhotoIssue[] {
  const { mean, sharpness } = photoStats(gray, width, height);
  const issues: PhotoIssue[] = [];
  if (mean < DARK_LIMIT) issues.push('dark');
  else if (mean > BRIGHT_LIMIT) issues.push('bright');
  // Very dark photos have little detail anyway; only call them blurry when the light is fine.
  if (sharpness < BLUR_LIMIT && !issues.includes('dark')) issues.push('blurry');
  return issues;
}

/** Checks a photo (an object URL) in the browser. Returns no issues if the check cannot run. */
export async function checkPhotoQuality(url: string): Promise<PhotoIssue[]> {
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, ANALYSIS_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return [];
    ctx.drawImage(img, 0, 0, w, h);
    const { data } = ctx.getImageData(0, 0, w, h);
    const gray = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) gray[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
    return photoIssues(gray, w, h);
  } catch {
    return [];
  }
}
