import { photoIssues, photoStats } from '../photo-quality';

const W = 64;
const H = 48;
function image(fn: (x: number, y: number) => number): Float32Array {
  const g = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g[y * W + x] = fn(x, y);
  return g;
}
// A sharp checkerboard (strong edges) and a smooth gradient (no edges at all).
const sharp = image((x, y) => ((Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? 200 : 60));
const smooth = image((x) => 100 + x);

describe('photo quality', () => {
  it('measures brightness and sharpness', () => {
    expect(photoStats(sharp, W, H).sharpness).toBeGreaterThan(1000);
    expect(photoStats(smooth, W, H).sharpness).toBeLessThan(1);
    expect(photoStats(image(() => 128), W, H).mean).toBe(128);
  });

  it('passes a sharp, well lit photo', () => {
    expect(photoIssues(sharp, W, H)).toEqual([]);
  });

  it('flags blurry, dark and washed-out photos', () => {
    expect(photoIssues(smooth, W, H)).toEqual(['blurry']);
    expect(photoIssues(image((x, y) => ((x + y) % 2 ? 30 : 10)), W, H)).toEqual(['dark']);
    expect(photoIssues(image((x, y) => ((Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? 255 : 215)), W, H)).toEqual(['bright']);
  });
});
