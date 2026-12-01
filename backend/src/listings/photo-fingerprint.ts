import sharp from 'sharp';

// Perceptual hash (pHash): shrink to 32x32 greyscale, take the 8x8 lowest frequencies of a DCT
// and record whether each is above the median. The overall structure of a photo survives resizing,
// recompression, colour tweaks and small crops, so a reused photo still matches.
// Tuned on sample photos: edited copies differed by 0–12 of 64 bits (most 0–6), different photos
// by 24 or more. Free and fast (a few ms per photo with sharp).
const N = 32;
const COS: number[][] = Array.from({ length: 8 }, (_, u) => Array.from({ length: N }, (_, x) => Math.cos(((2 * x + 1) * u * Math.PI) / (2 * N))));

export async function photoFingerprint(input: Buffer): Promise<string> {
  const px = await sharp(input).rotate().greyscale().resize(N, N, { fit: 'fill', kernel: 'linear' }).extractChannel(0).raw().toBuffer();
  const coeffs: number[] = [];
  for (let u = 0; u < 8; u++) {
    for (let v = 0; v < 8; v++) {
      let sum = 0;
      for (let y = 0; y < N; y++) {
        let row = 0;
        for (let x = 0; x < N; x++) row += px[y * N + x] * COS[v][x];
        sum += row * COS[u][y];
      }
      coeffs.push(sum);
    }
  }
  // A plain photo (a blank wall or screen) has almost no structure to compare: return all zeros,
  // which isDistinctive() rejects, instead of a hash made of rounding noise.
  if (Math.max(...coeffs.slice(1).map(Math.abs)) < 500) return '0000000000000000';
  // The first value is the average brightness; it is left out so lighting changes do not matter.
  const median = coeffs.slice(1).sort((a, b) => a - b)[31];
  let hex = '';
  for (let i = 0; i < 64; i += 4) {
    let nibble = 0;
    for (let j = i; j < i + 4; j++) nibble = (nibble << 1) | (j > 0 && coeffs[j] > median ? 1 : 0);
    hex += nibble.toString(16);
  }
  return hex;
}

export function hammingHex(a: string, b: string): number {
  let d = 0;
  for (let i = 0; i < a.length; i += 4) {
    let x = parseInt(a.slice(i, i + 4), 16) ^ parseInt(b.slice(i, i + 4), 16);
    while (x) {
      d += x & 1;
      x >>= 1;
    }
  }
  return d;
}

// Plain photos (a white wall, a blank screen) all hash to nearly the same value, so they would
// "match" each other by chance. Those are not compared.
export function isDistinctive(hash: string): boolean {
  const ones = hammingHex(hash, '0000000000000000');
  return ones >= 8 && ones <= 56;
}

// At most this many differing bits counts as the same photo.
export const SAME_PHOTO_MAX_DISTANCE = 10;
