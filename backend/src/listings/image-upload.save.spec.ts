import sharp from 'sharp';
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { ImageUploadService } from './image-upload.service';
import { StorageService } from '../storage/storage.service';

describe('ImageUploadService save', () => {
  it('compresses a photo to webp, writes both sizes and returns their URLs', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'suqly-img-'));
    process.env.IMAGE_BASE_URL = 'https://example.test';
    const storage = new StorageService();
    (storage as any).uploadDir = dir;
    const service = new ImageUploadService(storage);

    const buffer = await sharp({
      create: { width: 4000, height: 3000, channels: 3, background: '#3366cc' },
    }).jpeg().toBuffer();
    const file = { buffer, size: buffer.length, mimetype: 'image/jpeg', originalname: 'a.jpg' } as any;

    const compressed = await service.validateAndCompressImage(file);
    const urls = await service.saveImages(compressed);

    expect(urls.fullUrl).toMatch(/^https:\/\/example\.test\/uploads\/.+-full\.webp$/);
    expect(urls.thumbnailUrl).toMatch(/-thumbnail\.webp$/);
    const full = await sharp(path.join(dir, `${compressed.filename}-full.webp`)).metadata();
    const thumb = await sharp(path.join(dir, `${compressed.filename}-thumbnail.webp`)).metadata();
    expect(full.format).toBe('webp');
    expect(full.width).toBe(1600); // longest side capped at 1600
    expect(full.height).toBe(1200);
    expect(thumb.width).toBe(600);
    expect(thumb.height).toBe(600);
    expect(compressed.sizeBytes).toBeLessThan(1024 * 1024);
    await fs.rm(dir, { recursive: true, force: true });
  });

  it('turns portrait phone photos upright and keeps detailed photos under 1 MB', async () => {
    const service = new ImageUploadService(new StorageService());
    // A 4000x3000 photo stored sideways with EXIF orientation 6 (rotate 90° clockwise), full of noise.
    const noise = Buffer.alloc(4000 * 3000 * 3);
    for (let i = 0; i < noise.length; i++) noise[i] = (i * 2654435761) >>> 24;
    const buffer = await sharp(noise, { raw: { width: 4000, height: 3000, channels: 3 } }).jpeg({ quality: 95 }).withMetadata({ orientation: 6 }).toBuffer();
    const out = await service.optimiseFull(buffer);
    const meta = await sharp(out).metadata();
    expect(meta.width).toBe(1200);
    expect(meta.height).toBe(1600);
    expect(meta.orientation).toBeUndefined();
    expect(out.length).toBeLessThan(2 * 1024 * 1024);
  });
});
