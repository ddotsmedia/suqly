// Shrinks phone photos in the browser before upload: faster on mobile data and avoids the
// 5 MB server limit. Small JPEG/WebP files that already fit are sent unchanged.
export const MAX_EDGE = 2560;
export const KEEP_BELOW_BYTES = 1.5 * 1024 * 1024;

export function targetSize(width: number, height: number, maxEdge = MAX_EDGE): { width: number; height: number } {
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

export async function prepareImage(file: File, width: number, height: number): Promise<File> {
  const fits = file.size <= KEEP_BELOW_BYTES && Math.max(width, height) <= MAX_EDGE && /image\/(jpeg|webp)/.test(file.type);
  if (fits || typeof document === 'undefined') return file;
  try {
    const bitmap = await createImageBitmap(file);
    const size = targetSize(bitmap.width, bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.fillStyle = '#fff'; // transparent PNGs get a white background instead of black
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.drawImage(bitmap, 0, 0, size.width, size.height);
    bitmap.close?.();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    if (!blob || blob.size >= file.size) return file.size <= 5 * 1024 * 1024 ? file : blob ? new File([blob], rename(file.name), { type: 'image/jpeg' }) : file;
    return new File([blob], rename(file.name), { type: 'image/jpeg' });
  } catch {
    return file;
  }
}

function rename(name: string) {
  return `${name.replace(/\.[^.]+$/, '') || 'photo'}.jpg`;
}
