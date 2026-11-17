import { targetSize } from '@/lib/image-prep';

describe('targetSize', () => {
  it('keeps small photos as they are', () => {
    expect(targetSize(1600, 1200)).toEqual({ width: 1600, height: 1200 });
  });
  it('shrinks the longest edge to 2560 and keeps the shape', () => {
    expect(targetSize(4032, 3024)).toEqual({ width: 2560, height: 1920 });
    expect(targetSize(3024, 4032)).toEqual({ width: 1920, height: 2560 });
  });
});
