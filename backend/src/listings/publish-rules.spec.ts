import { BadRequestException } from '@nestjs/common';
import { ListingsService } from './listings.service';

describe('ListingsService.publish', () => {
  const make = (status: string, opts: { approveNewAds?: boolean; publishedAt?: Date } = {}) => {
    const service: any = Object.create(ListingsService.prototype);
    const listing = { id: 1, userId: 7, status, title: 'Toyota Camry', category: 'motors', emirate: 'dubai', publishedAt: opts.publishedAt ?? null };
    if (opts.approveNewAds !== undefined) service.settingsService = { moderation: jest.fn(async () => ({ approveNewAds: opts.approveNewAds })) };
    service.findById = jest.fn(async () => listing);
    service.listingsRepository = { save: jest.fn(async (l: any) => l) };
    service.moderationService = { autoFlagListing: jest.fn() };
    return service;
  };

  it.each(['on_hold', 'pending_review', 'sold'])('refuses to publish a %s ad', async (status) => {
    await expect(make(status).publish(1, 7)).rejects.toBeInstanceOf(BadRequestException);
  });

  it.each(['draft', 'paused', 'expired'])('publishes a %s ad', async (status) => {
    const s = make(status);
    await expect(s.publish(1, 7)).resolves.toMatchObject({ status: 'active' });
  });

  it('leaves a live ad alone', async () => {
    const s = make('active');
    await s.publish(1, 7);
    expect(s.listingsRepository.save).not.toHaveBeenCalled();
  });

  describe('with ad approval switched on', () => {
    it('sends a first-time ad for approval instead of putting it live', async () => {
      const s = make('draft', { approveNewAds: true });
      const out = await s.publish(1, 7);
      expect(out).toMatchObject({ status: 'pending_review', publishedAt: null });
      expect(out.expiresAt).toBeUndefined();
      expect(s.moderationService.autoFlagListing).toHaveBeenCalled();
    });

    it.each(['paused', 'expired'])('puts a previously approved %s ad straight back live', async (status) => {
      const s = make(status, { approveNewAds: true, publishedAt: new Date('2026-11-01') });
      await expect(s.publish(1, 7)).resolves.toMatchObject({ status: 'active' });
    });

    it('a resubmitted (rejected) draft goes back to the queue', async () => {
      const s = make('draft', { approveNewAds: true });
      await expect(s.publish(1, 7)).resolves.toMatchObject({ status: 'pending_review' });
    });

    it('tells the seller an ad already waiting cannot be published again', async () => {
      await expect(make('pending_review', { approveNewAds: true }).publish(1, 7)).rejects.toThrow(/waiting for approval/);
    });
  });

  it('publishes straight away when approval is switched off', async () => {
    await expect(make('draft', { approveNewAds: false }).publish(1, 7)).resolves.toMatchObject({ status: 'active' });
  });
});
