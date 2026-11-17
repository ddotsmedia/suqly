import { formatBytes, needsWork, targetSize } from '@/lib/image-prep';

describe('image-prep', () => {
  it('keeps small photos as they are', () => {
    expect(targetSize(1600, 1200)).toEqual({ width: 1600, height: 1200 });
  });
  it('shrinks the longest edge and keeps the shape', () => {
    expect(targetSize(4032, 3024)).toEqual({ width: 2048, height: 1536 });
    expect(targetSize(3024, 4032, 1600)).toEqual({ width: 1200, height: 1600 });
  });
  it('only touches photos that are big, oversized or not JPEG/WebP', () => {
    expect(needsWork(600 * 1024, 1600, 1200, 'image/jpeg')).toBe(false);
    expect(needsWork(3 * 1024 * 1024, 1600, 1200, 'image/jpeg')).toBe(true);
    expect(needsWork(600 * 1024, 4000, 3000, 'image/jpeg')).toBe(true);
    expect(needsWork(600 * 1024, 1600, 1200, 'image/png')).toBe(true);
    expect(needsWork(600 * 1024, 1600, 1200, 'image/heic')).toBe(true);
  });
  it('formats sizes for sellers', () => {
    expect(formatBytes(8.4 * 1024 * 1024)).toBe('8.4 MB');
    expect(formatBytes(620 * 1024)).toBe('620 KB');
  });
});
