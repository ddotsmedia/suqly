import { isOwnStoredUrl, r2ConfigFromEnv, StorageService } from './storage.service';

const R2 = {
  R2_ACCOUNT_ENDPOINT: 'https://acc.r2.cloudflarestorage.com',
  R2_ACCESS_KEY_ID: 'id',
  R2_SECRET_ACCESS_KEY: 'secret',
  R2_BUCKET: 'suqly-images',
  R2_PUBLIC_URL: 'https://images.suqly.com/',
};

describe('StorageService', () => {
  const saved = { ...process.env };
  afterEach(() => {
    process.env = { ...saved };
  });

  it('uses R2 only when every variable is set and https', () => {
    expect(r2ConfigFromEnv({})).toBeNull();
    expect(r2ConfigFromEnv({ ...R2, R2_SECRET_ACCESS_KEY: '' })).toBeNull();
    expect(r2ConfigFromEnv({ ...R2, R2_PUBLIC_URL: 'http://x' })).toBeNull();
    expect(r2ConfigFromEnv(R2)).toMatchObject({ bucket: 'suqly-images', publicUrl: 'https://images.suqly.com' });
  });

  it('accepts its own local and R2 URLs, nothing else', () => {
    const env = { ...R2, IMAGE_BASE_URL: 'https://api.suqly.com' };
    expect(isOwnStoredUrl('https://api.suqly.com/uploads/a-full.webp', env)).toBe(true);
    expect(isOwnStoredUrl('https://images.suqly.com/listings/abc-1-full.webp', env)).toBe(true);
    expect(isOwnStoredUrl('https://images.suqly.com/other/abc.webp', env)).toBe(false);
    expect(isOwnStoredUrl('https://evil.com/listings/abc.webp', env)).toBe(false);
    expect(isOwnStoredUrl('https://api.suqly.com/uploads/../.env', env)).toBe(false);
    expect(isOwnStoredUrl('https://images.suqly.com/listings/a.webp', { IMAGE_BASE_URL: 'https://api.suqly.com' })).toBe(false);
  });

  it('uploads to R2 with a one-year cache and deletes by key', async () => {
    Object.assign(process.env, R2);
    const storage = new StorageService();
    const send = jest.fn().mockResolvedValue({});
    (storage as any).client.send = send;
    expect(storage.usingR2).toBe(true);
    const url = await storage.put('listings/abc-1-full.webp', Buffer.from('x'));
    expect(url).toBe('https://images.suqly.com/listings/abc-1-full.webp');
    expect(send.mock.calls[0][0].input).toMatchObject({ Bucket: 'suqly-images', Key: 'listings/abc-1-full.webp', ContentType: 'image/webp', CacheControl: expect.stringContaining('immutable') });
    await storage.remove(url);
    expect(send.mock.calls[1][0].input).toEqual({ Bucket: 'suqly-images', Key: 'listings/abc-1-full.webp' });
  });

  it('refuses unexpected keys and never throws on remove', async () => {
    const storage = new StorageService();
    await expect(storage.put('../etc/passwd', Buffer.from('x'))).rejects.toThrow();
    await expect(storage.remove('http://localhost:3001/uploads/missing.webp')).resolves.toBeUndefined();
  });
});
