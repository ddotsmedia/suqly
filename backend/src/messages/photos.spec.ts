import sharp from 'sharp';
import { isForgedPhoto, parsePhotoUrl, prepareChatPhoto, PHOTO_PREFIX } from './photos';
import { pushPreview } from './messages.service';

describe('chat photos', () => {
  const saved = process.env.IMAGE_BASE_URL;
  beforeAll(() => {
    process.env.IMAGE_BASE_URL = 'https://suqly.com/api';
  });
  afterAll(() => {
    process.env.IMAGE_BASE_URL = saved;
  });
  const id = '0f8fad5b-d9cb-469f-a165-70867728950e';

  it('accepts only chat photos this server stored', () => {
    const local = `https://suqly.com/api/uploads/chat-${id}.webp`;
    expect(parsePhotoUrl(`${PHOTO_PREFIX}${local}`)).toBe(local);
    expect(parsePhotoUrl(`${PHOTO_PREFIX}https://evil.com/uploads/chat-${id}.webp`)).toBeNull();
    expect(parsePhotoUrl(`${PHOTO_PREFIX}https://suqly.com/api/uploads/${id}-full.webp`)).toBeNull(); // listing photo
    expect(parsePhotoUrl('Is this available?')).toBeNull();
    expect(isForgedPhoto(`${PHOTO_PREFIX}https://evil.com/x.webp`)).toBe(true);
    expect(isForgedPhoto('Hello')).toBe(false);
  });

  it('shrinks, rotates and strips photos; refuses non-images', async () => {
    const big = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: '#0a0' } }).jpeg().withMetadata({ orientation: 6 }).toBuffer();
    const out = await prepareChatPhoto(big);
    const meta = await sharp(out).metadata();
    expect(meta.format).toBe('webp');
    expect([meta.width, meta.height]).toEqual([1067, 1600]);
    expect(meta.orientation).toBeUndefined();
    await expect(prepareChatPhoto(Buffer.from('not an image'))).rejects.toThrow();
  });

  it('shows a friendly lock-screen text for photos', () => {
    expect(pushPreview(`${PHOTO_PREFIX}https://x/y.webp`, 5)).toMatchObject({ title: 'New photo on Suqly', body: 'Sent you a photo' });
  });
});
