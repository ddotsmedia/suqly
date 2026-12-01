import sharp from 'sharp';
import { hammingHex, isDistinctive, photoFingerprint, SAME_PHOTO_MAX_DISTANCE } from './photo-fingerprint';

// A random but repeatable "photo" (seeded noise blurred into blobs, like real image structure).
async function photo(seed: number, w = 800, h = 600): Promise<Buffer> {
  let x = seed;
  const rnd = () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648) * 255;
  const raw = Buffer.alloc(80 * 60 * 3);
  for (let i = 0; i < raw.length; i++) raw[i] = rnd();
  return sharp(raw, { raw: { width: 80, height: 60, channels: 3 } }).resize(w, h).blur(8).jpeg({ quality: 90 }).toBuffer();
}

describe('photoFingerprint', () => {
  it('gives 16 hex characters', async () => {
    expect(await photoFingerprint(await photo(1))).toMatch(/^[0-9a-f]{16}$/);
  });

  it('matches the same photo after resizing, recompressing and a small crop', async () => {
    const original = await photo(7);
    const base = await photoFingerprint(original);
    const smaller = await photoFingerprint(await sharp(original).resize(400).webp({ quality: 60 }).toBuffer());
    const cropped = await photoFingerprint(await sharp(original).extract({ left: 10, top: 8, width: 780, height: 584 }).toBuffer());
    expect(hammingHex(base, smaller)).toBeLessThanOrEqual(SAME_PHOTO_MAX_DISTANCE);
    expect(hammingHex(base, cropped)).toBeLessThanOrEqual(SAME_PHOTO_MAX_DISTANCE);
  });

  it('tells different photos apart', async () => {
    const a = await photoFingerprint(await photo(3));
    const b = await photoFingerprint(await photo(11));
    expect(hammingHex(a, b)).toBeGreaterThan(SAME_PHOTO_MAX_DISTANCE * 2);
  });

  it('skips plain photos that would match anything', async () => {
    const blank = await sharp({ create: { width: 800, height: 600, channels: 3, background: '#ffffff' } }).png().toBuffer();
    expect(isDistinctive(await photoFingerprint(blank))).toBe(false);
    expect(isDistinctive(await photoFingerprint(await photo(5)))).toBe(true);
  });
});

describe('hammingHex', () => {
  it('counts differing bits', () => {
    expect(hammingHex('0000000000000000', '0000000000000000')).toBe(0);
    expect(hammingHex('0000000000000000', 'ffffffffffffffff')).toBe(64);
    expect(hammingHex('000000000000000f', '0000000000000001')).toBe(3);
  });
});
