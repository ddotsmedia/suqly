import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import * as fs from 'fs/promises';
import * as path from 'path';

// Where uploaded photos live. Cloudflare R2 when the R2_* variables are set on the server,
// otherwise the backend's own uploads folder (served at /uploads). Switching to R2 needs no
// code change and existing photos keep working, because each photo stores its full URL.
export type R2Config = { endpoint: string; accessKeyId: string; secretAccessKey: string; bucket: string; publicUrl: string };

export function r2ConfigFromEnv(env: NodeJS.ProcessEnv = process.env): R2Config | null {
  const endpoint = env.R2_ACCOUNT_ENDPOINT?.trim();
  const accessKeyId = env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = env.R2_BUCKET?.trim();
  const publicUrl = env.R2_PUBLIC_URL?.trim().replace(/\/+$/, '');
  if (!endpoint || !accessKeyId || !secretAccessKey || !bucket || !publicUrl) return null;
  if (!/^https:\/\//.test(endpoint) || !/^https:\/\//.test(publicUrl)) return null;
  return { endpoint: endpoint.replace(/\/+$/, ''), accessKeyId, secretAccessKey, bucket, publicUrl };
}

const localBase = () => (process.env.IMAGE_BASE_URL || 'http://localhost:3001').replace(/\/+$/, '');
// Object keys we create: folder/uuid-timestamp-size.webp. Nothing else may be written or deleted.
const KEY_RE = /^(listings|chat)\/[A-Za-z0-9-]+\.(webp|jpg|png)$/;

// True for a URL this server created, in either store; used to refuse photos from elsewhere.
// Local-disk URLs stay valid after a switch to R2, so older ads can still be edited.
export function isOwnStoredUrl(url: unknown, env: NodeJS.ProcessEnv = process.env): boolean {
  if (typeof url !== 'string' || url.includes('..')) return false;
  const base = (env.IMAGE_BASE_URL || 'http://localhost:3001').replace(/\/+$/, '');
  if (url.startsWith(`${base}/uploads/`)) return true;
  const r2 = r2ConfigFromEnv(env);
  return !!r2 && url.startsWith(`${r2.publicUrl}/`) && KEY_RE.test(url.slice(r2.publicUrl.length + 1));
}

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly logger = new Logger('Storage');
  private readonly r2 = r2ConfigFromEnv();
  private readonly client = this.r2
    ? new S3Client({
        region: 'auto',
        endpoint: this.r2.endpoint,
        credentials: { accessKeyId: this.r2.accessKeyId, secretAccessKey: this.r2.secretAccessKey },
      })
    : null;
  private readonly uploadDir = path.join(process.cwd(), 'uploads');

  onModuleInit() {
    this.logger.log(this.r2 ? `Image storage: Cloudflare R2 (${this.r2.bucket})` : 'Image storage: local uploads folder');
  }

  get usingR2(): boolean {
    return !!this.client;
  }

  // Stores a file and returns its public URL.
  async put(key: string, body: Buffer, contentType = 'image/webp'): Promise<string> {
    if (!KEY_RE.test(key)) throw new Error(`Refusing to store unexpected key ${key}`);
    if (this.client && this.r2) {
      await this.client.send(
        new PutObjectCommand({
          Bucket: this.r2.bucket,
          Key: key,
          Body: body,
          ContentType: contentType,
          // Names are unique per upload, so browsers and Cloudflare may keep them for a year.
          CacheControl: 'public, max-age=31536000, immutable',
        }),
      );
      return `${this.r2.publicUrl}/${key}`;
    }
    // Local disk keeps the old flat layout (uploads/<name>) that /uploads serves.
    const name = path.basename(key);
    await fs.mkdir(this.uploadDir, { recursive: true });
    await fs.writeFile(path.join(this.uploadDir, name), body);
    return `${localBase()}/uploads/${name}`;
  }

  isOwnUrl(url: unknown): boolean {
    return isOwnStoredUrl(url);
  }

  // Best-effort removal of a stored photo; a failure is logged, never thrown, so deleting an ad
  // or message cannot fail because of storage.
  async remove(url: string | null | undefined): Promise<void> {
    if (!url || !this.isOwnUrl(url)) return;
    try {
      if (this.client && this.r2 && url.startsWith(`${this.r2.publicUrl}/`)) {
        await this.client.send(new DeleteObjectCommand({ Bucket: this.r2.bucket, Key: url.slice(this.r2.publicUrl.length + 1) }));
      } else if (url.startsWith(`${localBase()}/uploads/`)) {
        await fs.unlink(path.join(this.uploadDir, path.basename(url)));
      }
    } catch (error) {
      this.logger.warn(`Could not remove ${url}: ${(error as Error).message}`);
    }
  }
}
