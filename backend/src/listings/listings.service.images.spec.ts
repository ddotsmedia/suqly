import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ListingsService } from './listings.service';
import { Listing } from './listing.entity';
import { ListingImage } from './listing-image.entity';
import { ListingPriceHistory } from './listing-price-history.entity';
import { UsersService } from '../users/users.service';
import { ImageCompressionService } from './image-compression.service';
import { ModerationService } from '../moderation/moderation.service';

// Audit T1: images may only be attached to a listing by its owner.
describe('ListingsService image attachment ownership', () => {
  let service: ListingsService;
  const OWNER = 7;
  const OTHER = 99;
  const listingRepo = { findOne: jest.fn() };
  const imageRepo = { create: jest.fn((d) => d), save: jest.fn(async (d) => ({ id: 1, ...d })), count: jest.fn(async () => 0) };
  process.env.IMAGE_BASE_URL = 'https://suqly.com/api';
  const compression = {
    compressImage: jest.fn(async () => ({ thumbnail: Buffer.from('t'), full: Buffer.from('f') })),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    listingRepo.findOne.mockResolvedValue({ id: 5, userId: OWNER, images: [] });
    const moduleRef = await Test.createTestingModule({
      providers: [
        ListingsService,
        { provide: getRepositoryToken(Listing), useValue: listingRepo },
        { provide: getRepositoryToken(ListingImage), useValue: imageRepo },
        { provide: getRepositoryToken(ListingPriceHistory), useValue: {} },
        { provide: UsersService, useValue: {} },
        { provide: ImageCompressionService, useValue: compression },
        { provide: ModerationService, useValue: {} },
      ],
    }).compile();
    service = moduleRef.get(ListingsService);
  });

  it('lets the owner attach an image by URL', async () => {
    const img = await service.addImage(5, OWNER, 'https://suqly.com/api/uploads/a-full.webp', 'https://suqly.com/api/uploads/a-thumbnail.webp');
    expect(img.listingId).toBe(5);
    expect(imageRepo.save).toHaveBeenCalledTimes(1);
  });

  it('rejects a different user and saves nothing', async () => {
    await expect(service.addImage(5, OTHER, 'https://x.test/a.webp', undefined as any)).rejects.toBeInstanceOf(ForbiddenException);
    expect(imageRepo.save).not.toHaveBeenCalled();
  });

  it('rejects a missing caller id', async () => {
    await expect(service.addImage(5, undefined as any, 'https://x.test/a.webp', undefined as any)).rejects.toBeInstanceOf(ForbiddenException);
    expect(imageRepo.save).not.toHaveBeenCalled();
  });

  it('returns 404 for a missing listing', async () => {
    listingRepo.findOne.mockResolvedValue(null);
    await expect(service.addImage(404, OWNER, 'https://x.test/a.webp', undefined as any)).rejects.toBeInstanceOf(NotFoundException);
    expect(imageRepo.save).not.toHaveBeenCalled();
  });

  it.each(['javascript:alert(1)', 'data:image/png;base64,AAAA', 'not a url', '', 'ftp://x.test/a.webp'])(
    'rejects image URL %p',
    async (url) => {
      await expect(service.addImage(5, OWNER, url, undefined as any)).rejects.toBeInstanceOf(BadRequestException);
      expect(imageRepo.save).not.toHaveBeenCalled();
    },
  );

  it('rejects a bad thumbnail URL', async () => {
    await expect(service.addImage(5, OWNER, 'https://x.test/a.webp', 'javascript:alert(1)')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('enforces ownership on the base64 path before compressing', async () => {
    await expect(service.addImageWithCompression(5, OTHER, Buffer.from('img').toString('base64'))).rejects.toBeInstanceOf(ForbiddenException);
    expect(compression.compressImage).not.toHaveBeenCalled();
    expect(imageRepo.save).not.toHaveBeenCalled();
  });

  it('lets the owner attach a base64 image', async () => {
    await service.addImageWithCompression(5, OWNER, Buffer.from('img').toString('base64'));
    expect(imageRepo.save).toHaveBeenCalledTimes(1);
  });

  it('refuses outside image URLs and an 11th photo', async () => {
    await expect(service.addImage(5, OWNER, 'https://evil.test/uploads/a.webp', undefined as any)).rejects.toThrow('Upload photos through Suqly.');
    imageRepo.count.mockResolvedValueOnce(10);
    await expect(service.addImage(5, OWNER, 'https://suqly.com/api/uploads/b-full.webp', undefined as any)).rejects.toThrow('at most 10 photos');
  });
});
