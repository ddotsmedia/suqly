// Optimises photos in the browser before upload: right-sized, re-encoded and, where it can be
// done without visible loss, under 1 MB. The server makes the final 1600px WebP, so anything
// bigger than ~2048px is wasted upload time on mobile data.
export const MAX_EDGE = 2048;
export const FALLBACK_EDGE = 1600; // still sharp on a laptop screen, used only if needed for size
export const TARGET_BYTES = 1024 * 1024;
// Below this quality, compression artefacts start to show on detailed photos, so we stop there
// and accept a slightly larger file instead.
export const QUALITY_STEPS = [0.86, 0.8, 0.75, 0.7];

export type Prepared = { file: File; before: number; after: number; width: number; height: number; changed: boolean };

export function targetSize(width: number, height: number, maxEdge = MAX_EDGE): { width: number; height: number } {
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

// Already small and in a web format: send as is.
export function needsWork(size: number, width: number, height: number, type: string): boolean {
  return size > TARGET_BYTES || Math.max(width, height) > MAX_EDGE || !/image\/(jpeg|webp)/.test(type);
}

export function formatBytes(n: number): string {
  return n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

function encode(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

export async function prepareImage(file: File, width: number, height: number): Promise<Prepared> {
  const keep: Prepared = { file, before: file.size, after: file.size, width, height, changed: false };
  if (!needsWork(file.size, width, height, file.type) || typeof document === 'undefined') return keep;
  try {
    // createImageBitmap applies the photo's EXIF rotation, so portrait phone shots stay upright.
    const bitmap = await createImageBitmap(file);
    let best: { blob: Blob; w: number; h: number } | null = null;
    for (const edge of [MAX_EDGE, FALLBACK_EDGE]) {
      const size = targetSize(bitmap.width, bitmap.height, edge);
      const canvas = document.createElement('canvas');
      canvas.width = size.width;
      canvas.height = size.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) break;
      ctx.fillStyle = '#fff'; // transparent PNGs get a white background instead of black
      ctx.fillRect(0, 0, size.width, size.height);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bitmap, 0, 0, size.width, size.height);
      for (const q of QUALITY_STEPS) {
        // WebP is ~30% smaller than JPEG at the same quality; Safari < 14 falls back to JPEG.
        let blob = await encode(canvas, 'image/webp', q);
        if (!blob || blob.type !== 'image/webp') blob = await encode(canvas, 'image/jpeg', q);
        if (!blob) continue;
        if (!best || blob.size < best.blob.size) best = { blob, w: size.width, h: size.height };
        if (blob.size <= TARGET_BYTES) break;
      }
      if (best && best.blob.size <= TARGET_BYTES) break;
    }
    bitmap.close?.();
    if (!best || (best.blob.size >= file.size && /image\/(jpeg|webp)/.test(file.type) && Math.max(width, height) <= MAX_EDGE)) return keep;
    const ext = best.blob.type === 'image/webp' ? 'webp' : 'jpg';
    const out = new File([best.blob], `${file.name.replace(/\.[^.]+$/, '') || 'photo'}.${ext}`, { type: best.blob.type });
    return { file: out, before: file.size, after: out.size, width: best.w, height: best.h, changed: true };
  } catch {
    return keep;
  }
}
