import { Injectable, BadRequestException } from '@nestjs/common';
import sharp from 'sharp';
import { StorageService } from '../storage/storage.service';
import { randomUUID as uuidv4 } from 'crypto';
import { LISTING_IMAGES_MAX, PHOTO_UPLOAD_MAX_BYTES } from './listing-limits';

interface CompressedImage {
  id: string;
  thumbnailBuffer: Buffer;
  fullBuffer: Buffer;
  filename: string;
  sizeBytes: number;
}

@Injectable()
export class ImageUploadService {
  constructor(private readonly storage: StorageService) {}

  private readonly maxFileSize = PHOTO_UPLOAD_MAX_BYTES; // large originals are fine: they are always resized
  private readonly minWidth = 400;
  private readonly minHeight = 300;
  private readonly allowedFormats = ['image/jpeg', 'image/png', 'image/webp'];
  private readonly thumbnailWidth = 600; // cards show ~300px; 600 keeps them sharp on phone screens
  private readonly fullEdge = 1600; // longest side of the photo buyers open
  private readonly targetBytes = 1024 * 1024; // aim for under 1 MB per photo
  // Quality steps tried until the photo fits; 74 is the floor where artefacts stay invisible.
  private readonly qualitySteps = [84, 80, 77, 74];

  async validateAndCompressImage(
    file: Express.Multer.File,
  ): Promise<CompressedImage> {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    if (file.size > this.maxFileSize) {
      throw new BadRequestException(
        `File size exceeds ${this.maxFileSize / 1024 / 1024}MB limit`,
      );
    }

    if (!this.allowedFormats.includes(file.mimetype)) {
      throw new BadRequestException(
        `Invalid image format. Allowed: ${this.allowedFormats.join(', ')}`,
      );
    }

    const metadata = await sharp(file.buffer).metadata();

    if (
      !metadata.width ||
      !metadata.height ||
      metadata.width < this.minWidth ||
      metadata.height < this.minHeight
    ) {
      throw new BadRequestException(
        `Image dimensions must be at least ${this.minWidth}x${this.minHeight}px`,
      );
    }

    const imageId = uuidv4();
    const filename = `${imageId}-${Date.now()}`;

    // rotate() applies the EXIF orientation, so portrait phone photos are not shown sideways;
    // metadata (including GPS location) is dropped from the output.
    const thumbnailBuffer = await sharp(file.buffer)
      .rotate()
      .resize(this.thumbnailWidth, this.thumbnailWidth, {
        fit: 'cover',
        position: 'attention',
      })
      .webp({ quality: 76, smartSubsample: true, effort: 4 })
      .toBuffer();

    const fullBuffer = await this.optimiseFull(file.buffer);

    return {
      id: imageId,
      thumbnailBuffer,
      fullBuffer,
      filename,
      sizeBytes: fullBuffer.length,
    };
  }

  // Largest quality that keeps the photo under 1 MB; very detailed photos that still do not fit
  // keep the floor quality rather than looking blocky.
  async optimiseFull(input: Buffer): Promise<Buffer> {
    const base = sharp(input).rotate().resize(this.fullEdge, this.fullEdge, { fit: 'inside', withoutEnlargement: true });
    let out: Buffer | null = null;
    for (const quality of this.qualitySteps) {
      out = await base.clone().webp({ quality, smartSubsample: true, effort: 4 }).toBuffer();
      if (out.length <= this.targetBytes) break;
    }
    return out!;
  }

  async validateMultipleImages(files: Express.Multer.File[]): Promise<void> {
    if (!files || files.length === 0) {
      throw new BadRequestException('No files provided');
    }

    if (files.length > LISTING_IMAGES_MAX) {
      throw new BadRequestException(`Maximum ${LISTING_IMAGES_MAX} images per upload`);
    }

    for (const file of files) {
      if (file.size > this.maxFileSize) {
        throw new BadRequestException(
          `File ${file.originalname} exceeds size limit`,
        );
      }

      if (!this.allowedFormats.includes(file.mimetype)) {
        throw new BadRequestException(
          `File ${file.originalname} has invalid format`,
        );
      }
    }
  }

  // Stores both sizes (Cloudflare R2 when configured, else the uploads folder) and returns their URLs.
  async saveImages(
    image: CompressedImage,
  ): Promise<{ fullUrl: string; thumbnailUrl: string }> {
    const [thumbnailUrl, fullUrl] = await Promise.all([
      this.storage.put(`listings/${image.filename}-thumbnail.webp`, image.thumbnailBuffer),
      this.storage.put(`listings/${image.filename}-full.webp`, image.fullBuffer),
    ]);
    return { fullUrl, thumbnailUrl };
  }
}
