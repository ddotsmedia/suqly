import { NotFoundException } from '@nestjs/common';
import { groupingFor, normaliseFilters, PriceGuideService, toStats } from './price-guide.service';

describe('price guide helpers', () => {
  it('rounds and coerces raw stats', () => {
    expect(toStats({ count: '4', median: '61500.5', p25: 50000, p75: '70000.2', min: '45000', max: null })).toEqual({
      count: 4, median: 61501, p25: 50000, p75: 70000, min: 45000, max: 0,
    });
  });

  it('keeps only known motors filters, and a model only with a make', () => {
    expect(normaliseFilters('motors', { make: ' Toyota ', model: 'Camry', emirate: 'DUBAI', x: '1' })).toEqual({ make: 'Toyota', model: 'Camry', emirate: 'dubai' });
    expect(normaliseFilters('motors', { model: 'Camry', emirate: 'mars' })).toEqual({});
  });

  it('defaults property to rent and validates type and bedrooms', () => {
    expect(normaliseFilters('property', {})).toEqual({ purpose: 'rent' });
    expect(normaliseFilters('property', { purpose: 'sale', propertyType: 'Villa', bedrooms: '3' })).toEqual({ purpose: 'sale', propertyType: 'villa', bedrooms: 3 });
    expect(normaliseFilters('property', { purpose: 'lease', propertyType: 'castle', bedrooms: '9' })).toEqual({ purpose: 'rent' });
  });

  it('groups one level below the most specific filter', () => {
    expect(groupingFor('motors', {}).name).toBe('make');
    expect(groupingFor('motors', { make: 'Toyota' }).name).toBe('model');
    expect(groupingFor('motors', { make: 'Toyota', model: 'Camry' }).name).toBe('year');
    expect(groupingFor('property', { purpose: 'rent' }).name).toBe('emirate');
    expect(groupingFor('property', { purpose: 'rent', emirate: 'dubai' }).name).toBe('community');
  });

  it('rejects other categories', async () => {
    const service = new PriceGuideService({} as never);
    await expect(service.guide('jobs', {})).rejects.toBeInstanceOf(NotFoundException);
  });
});
