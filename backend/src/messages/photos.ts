import sharp from 'sharp';
import { isOwnStoredUrl } from '../storage/storage.service';
import { PHOTO_UPLOAD_MAX_BYTES } from '../listings/listing-limits';

// A chat photo is an ordinary message whose text is "Photo: <url>" (like offers, no new table).
// Only URLs this server stored under chat/ are accepted, so nobody can post an outside image.
export const PHOTO_PREFIX = 'Photo: ';
const CHAT_NAME = /(?:\/chat\/|\/uploads\/)chat-[0-9a-f-]{36}\.webp$/;

export function parsePhotoUrl(content: unknown): string | null {
  if (typeof content !== 'string' || !content.startsWith(PHOTO_PREFIX)) return null;
  const url = content.slice(PHOTO_PREFIX.length).trim();
  return isOwnStoredUrl(url) && CHAT_NAME.test(url) ? url : null;
}

// True when a message claims to be a photo but points somewhere we did not store.
export function isForgedPhoto(content: unknown): boolean {
  return typeof content === 'string' && content.startsWith(PHOTO_PREFIX) && parsePhotoUrl(content) === null;
}

export const CHAT_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const CHAT_PHOTO_MAX_BYTES = PHOTO_UPLOAD_MAX_BYTES; // resized to 1600px WebP below

// Upright, metadata (GPS) removed, longest side 1600px, WebP. Throws on anything not an image.
export async function prepareChatPhoto(input: Buffer): Promise<Buffer> {
  const meta = await sharp(input).metadata();
  if (!meta.width || !meta.height || meta.width < 64 || meta.height < 64) throw new Error('too small');
  return sharp(input)
    .rotate()
    .resize(1600, 1600, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80, smartSubsample: true, effort: 4 })
    .toBuffer();
}
