import { Test, TestingModule } from '@nestjs/testing';
import { ImageUploadService } from './image-upload.service';
import { StorageService } from '../storage/storage.service';
import { BadRequestException } from '@nestjs/common';
import sharp from 'sharp';

describe('ImageUploadService', () => {
  let service: ImageUploadService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ImageUploadService, StorageService],
    }).compile();

    service = module.get<ImageUploadService>(ImageUploadService);
  });

  describe('validateAndCompressImage', () => {
    it('should compress JPEG image successfully', async () => {
      const buffer = await sharp({
        create: {
          width: 800,
          height: 600,
          channels: 3,
          background: { r: 255, g: 0, b: 0 },
        },
      })
        .jpeg()
        .toBuffer();

      const file = {
        buffer,
        mimetype: 'image/jpeg',
        size: buffer.length,
        originalname: 'test.jpg',
      } as Express.Multer.File;

      const result = await service.validateAndCompressImage(file);

      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      expect(result.thumbnailBuffer).toBeDefined();
      expect(result.fullBuffer).toBeDefined();
    });

    it('should compress PNG image successfully', async () => {
      const buffer = await sharp({
        create: {
          width: 1000,
          height: 800,
          channels: 4,
          background: { r: 0, g: 255, b: 0, alpha: 1 },
        },
      })
        .png()
        .toBuffer();

      const file = {
        buffer,
        mimetype: 'image/png',
        size: buffer.length,
        originalname: 'test.png',
      } as Express.Multer.File;

      const result = await service.validateAndCompressImage(file);

      expect(result.thumbnailBuffer.length).toBeLessThan(buffer.length);
    });

    it('accepts a large camera photo and stores only a resized WebP under 1 MB', async () => {
      // 6000x4000 noisy JPEG: well over the old 5 MB limit and hard to compress.
      const buffer = await sharp({ create: { width: 6000, height: 4000, channels: 3, background: { r: 128, g: 128, b: 128 }, noise: { type: 'gaussian', mean: 128, sigma: 30 } } })
        .jpeg({ quality: 95 })
        .toBuffer();
      expect(buffer.length).toBeGreaterThan(5 * 1024 * 1024);
      const result = await service.validateAndCompressImage({ buffer, mimetype: 'image/jpeg', size: buffer.length, originalname: 'camera.jpg' } as Express.Multer.File);
      const meta = await sharp(result.fullBuffer).metadata();
      expect(meta.format).toBe('webp');
      expect(Math.max(meta.width!, meta.height!)).toBe(1600);
      expect(result.fullBuffer.length).toBeLessThan(buffer.length / 4);
    }, 60_000);

    it('should reject files over 25 MB', async () => {
      const file = {
        buffer: Buffer.alloc(100),
        mimetype: 'image/jpeg',
        size: 26 * 1024 * 1024,
        originalname: 'large.jpg',
      } as Express.Multer.File;

      await expect(service.validateAndCompressImage(file)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should reject invalid image format', async () => {
      const file = {
        buffer: Buffer.from('fake'),
        mimetype: 'image/bmp',
        size: 100,
        originalname: 'test.bmp',
      } as Express.Multer.File;

      await expect(service.validateAndCompressImage(file)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should reject image with insufficient dimensions', async () => {
      const buffer = await sharp({
        create: {
          width: 200,
          height: 200,
          channels: 3,
          background: { r: 255, g: 0, b: 0 },
        },
      })
        .jpeg()
        .toBuffer();

      const file = {
        buffer,
        mimetype: 'image/jpeg',
        size: buffer.length,
        originalname: 'small.jpg',
      } as Express.Multer.File;

      await expect(service.validateAndCompressImage(file)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should reject missing file', async () => {
      await expect(service.validateAndCompressImage(null as any)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should validate multiple images', async () => {
      const buffer = await sharp({
        create: {
          width: 500,
          height: 400,
          channels: 3,
          background: { r: 0, g: 0, b: 255 },
        },
      })
        .jpeg()
        .toBuffer();

      const files = Array(5)
        .fill(null)
        .map(
          () =>
            ({
              buffer,
              mimetype: 'image/jpeg',
              size: buffer.length,
              originalname: 'test.jpg',
            }) as Express.Multer.File,
        );

      await expect(service.validateMultipleImages(files)).resolves.not.toThrow();
    });

    it('should reject more than 5 images', async () => {
      const buffer = Buffer.alloc(100);
      const files = Array(6)
        .fill(null)
        .map(
          () =>
            ({
              buffer,
              mimetype: 'image/jpeg',
              size: 100,
              originalname: 'test.jpg',
            }) as Express.Multer.File,
        );

      await expect(service.validateMultipleImages(files)).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
