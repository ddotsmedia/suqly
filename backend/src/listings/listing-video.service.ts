import { BadRequestException, ForbiddenException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { Repository } from 'typeorm';
import { StorageService } from '../storage/storage.service';
import { Listing } from './listing.entity';

export const VIDEO_MAX_BYTES = 50 * 1024 * 1024;
export const VIDEO_MAX_SECONDS = 60;
export const VIDEO_TYPES: Record<string, 'mp4' | 'webm' | 'mov'> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
};

// MP4 and MOV files carry "ftyp" at byte 4; WebM starts with the EBML magic number.
export function looksLikeVideo(head: Buffer, ext: string): boolean {
  if (ext === 'webm') return head.length >= 4 && head.readUInt32BE(0) === 0x1a45dfa3;
  return head.length >= 8 && head.toString('latin1', 4, 8) === 'ftyp';
}

// One short video per ad. The browser uploads straight to R2 with a signed URL (so big files
// never go through the API), then calls finish, which checks the file before attaching it.
@Injectable()
export class ListingVideoService {
  constructor(
    @InjectRepository(Listing) private readonly listings: Repository<Listing>,
    private readonly storage: StorageService,
  ) {}

  get enabled(): boolean {
    return this.storage.usingR2;
  }

  private async owned(listingId: number, userId: number): Promise<Listing> {
    const listing = await this.listings.findOne({ where: { id: listingId } });
    if (!listing) throw new NotFoundException('Listing not found');
    if (Number(listing.userId) !== Number(userId)) throw new ForbiddenException('Only the seller can change this ad');
    return listing;
  }

  async start(listingId: number, userId: number, body: { contentType?: unknown; size?: unknown }) {
    if (!this.enabled) throw new ServiceUnavailableException('Video uploads are not available yet.');
    await this.owned(listingId, userId);
    const contentType = typeof body?.contentType === 'string' ? body.contentType.toLowerCase() : '';
    const ext = VIDEO_TYPES[contentType];
    if (!ext) throw new BadRequestException('Use an MP4, MOV or WebM video.');
    const size = Number(body?.size);
    if (!Number.isInteger(size) || size <= 0) throw new BadRequestException('Video size is missing.');
    if (size > VIDEO_MAX_BYTES) throw new BadRequestException('Video is too large. The limit is 50 MB.');
    const key = `videos/${listingId}-${randomUUID()}.${ext}`;
    const uploadUrl = await this.storage.presignPut(key, contentType, size);
    return { key, uploadUrl, headers: { 'Content-Type': contentType } };
  }

  async finish(listingId: number, userId: number, key: unknown) {
    if (!this.enabled) throw new ServiceUnavailableException('Video uploads are not available yet.');
    const listing = await this.owned(listingId, userId);
    if (typeof key !== 'string' || !key.startsWith(`videos/${listingId}-`)) throw new BadRequestException('Unknown upload.');
    const ext = key.split('.').pop() ?? '';
    const file = await this.storage.inspect(key);
    if (!file) throw new BadRequestException('The upload did not finish. Try again.');
    const url = this.storage.publicUrlFor(key);
    if (!url || file.size > VIDEO_MAX_BYTES || !looksLikeVideo(file.head, ext)) {
      if (url) await this.storage.remove(url);
      throw new BadRequestException('That file is not a supported video.');
    }
    const old = listing.videoUrl;
    listing.videoUrl = url;
    await this.listings.save(listing);
    if (old && old !== url) await this.storage.remove(old);
    return { videoUrl: url };
  }

  async remove(listingId: number, userId: number) {
    const listing = await this.owned(listingId, userId);
    const old = listing.videoUrl;
    listing.videoUrl = null;
    await this.listings.save(listing);
    if (old) await this.storage.remove(old);
    return { videoUrl: null };
  }
}
