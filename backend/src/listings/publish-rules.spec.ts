import { BadRequestException } from '@nestjs/common';
import { ListingsService } from './listings.service';

describe('ListingsService.publish', () => {
  const make = (status: string) => {
    const service: any = Object.create(ListingsService.prototype);
    const listing = { id: 1, userId: 7, status, title: 'Toyota Camry', category: 'motors', emirate: 'dubai' };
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
});
