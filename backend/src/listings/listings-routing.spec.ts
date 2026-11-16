import { NotFoundException } from '@nestjs/common';
import { ListingsController } from './listings.controller';
import { ListingsModule } from './listings.module';
import { FeaturedListingsController } from './featured-listings.controller';
import { SavedSearchesController } from './saved-searches.controller';
import { ListingsService } from './listings.service';

// Nest matches routes in registration order, so fixed paths under /listings must be
// registered before /listings/:id or they are read as an id (and used to return 500).
describe('listings routing', () => {
  it('declares /listings/nearby before /listings/:id', () => {
    const methods = Object.getOwnPropertyNames(ListingsController.prototype);
    expect(methods.indexOf('getNearbyListings')).toBeGreaterThan(-1);
    expect(methods.indexOf('getNearbyListings')).toBeLessThan(methods.indexOf('getListing'));
  });

  it('declares POST /listings/upload/images before POST /listings/:id/images', () => {
    const methods = Object.getOwnPropertyNames(ListingsController.prototype);
    expect(methods.indexOf('uploadImages')).toBeGreaterThan(-1);
    expect(methods.indexOf('uploadImages')).toBeLessThan(methods.indexOf('addImage'));
  });

  it('registers /listings/featured and /listings/saved-searches before ListingsController', () => {
    const controllers: unknown[] = Reflect.getMetadata('controllers', ListingsModule);
    const at = (c: unknown) => controllers.indexOf(c);
    expect(at(FeaturedListingsController)).toBeLessThan(at(ListingsController));
    expect(at(SavedSearchesController)).toBeLessThan(at(ListingsController));
  });

  it('treats a non-numeric listing id as not found', async () => {
    const repo = { findOne: jest.fn() };
    const service = Object.assign(Object.create(ListingsService.prototype), { listingsRepository: repo }) as ListingsService;
    await expect(service.findById(Number.parseInt('abc'))).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.findById(0)).rejects.toBeInstanceOf(NotFoundException);
    expect(repo.findOne).not.toHaveBeenCalled();
  });
});
