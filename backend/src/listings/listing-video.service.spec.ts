import { BadRequestException, ForbiddenException, ServiceUnavailableException } from '@nestjs/common';
import { ListingVideoService, looksLikeVideo, VIDEO_MAX_BYTES } from './listing-video.service';

const mp4 = Buffer.from([0, 0, 0, 0x20, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0, 0, 0, 0]);
const webm = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0]);

function make(usingR2 = true, file: any = { size: 1000, contentType: 'video/mp4', head: mp4 }) {
  const listing: any = { id: 7, userId: 3, videoUrl: null };
  const repo: any = { findOne: jest.fn(async () => listing), save: jest.fn(async (l: any) => l) };
  const storage: any = {
    usingR2,
    presignPut: jest.fn(async (k: string) => `https://signed/${k}`),
    inspect: jest.fn(async () => file),
    publicUrlFor: (k: string) => `https://cdn.test/${k}`,
    remove: jest.fn(async () => undefined),
  };
  return { svc: new ListingVideoService(repo, storage), listing, storage };
}

describe('listing video', () => {
  it('recognises mp4/mov and webm by their first bytes', () => {
    expect(looksLikeVideo(mp4, 'mp4')).toBe(true);
    expect(looksLikeVideo(mp4, 'mov')).toBe(true);
    expect(looksLikeVideo(webm, 'webm')).toBe(true);
    expect(looksLikeVideo(Buffer.from('<html><body>'), 'mp4')).toBe(false);
  });

  it('is off without R2', async () => {
    await expect(make(false).svc.start(7, 3, { contentType: 'video/mp4', size: 10 })).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('signs an upload only for the seller, a video type and the size limit', async () => {
    const { svc } = make();
    await expect(svc.start(7, 9, { contentType: 'video/mp4', size: 10 })).rejects.toBeInstanceOf(ForbiddenException);
    await expect(svc.start(7, 3, { contentType: 'image/png', size: 10 })).rejects.toBeInstanceOf(BadRequestException);
    await expect(svc.start(7, 3, { contentType: 'video/mp4', size: VIDEO_MAX_BYTES + 1 })).rejects.toBeInstanceOf(BadRequestException);
    const r = await svc.start(7, 3, { contentType: 'video/quicktime', size: 1000 });
    expect(r.key).toMatch(/^videos\/7-[a-f0-9-]+\.mov$/);
  });

  it('attaches a checked upload and removes the previous video', async () => {
    const { svc, listing, storage } = make();
    listing.videoUrl = 'https://cdn.test/videos/7-old.mp4';
    const r = await svc.finish(7, 3, 'videos/7-abc.mp4');
    expect(r.videoUrl).toBe('https://cdn.test/videos/7-abc.mp4');
    expect(storage.remove).toHaveBeenCalledWith('https://cdn.test/videos/7-old.mp4');
  });

  it('refuses keys for another ad and files that are not video', async () => {
    await expect(make().svc.finish(7, 3, 'videos/8-abc.mp4')).rejects.toBeInstanceOf(BadRequestException);
    const bad = make(true, { size: 1000, contentType: 'video/mp4', head: Buffer.from('<html><body>....') });
    await expect(bad.svc.finish(7, 3, 'videos/7-abc.mp4')).rejects.toBeInstanceOf(BadRequestException);
    expect(bad.storage.remove).toHaveBeenCalledWith('https://cdn.test/videos/7-abc.mp4');
  });
});
