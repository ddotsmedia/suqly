import { BadRequestException } from '@nestjs/common';
import { adjustedPrice, carValue, estimate } from './car-value';

describe('car value', () => {
  it('adjusts for age and mileage', () => {
    expect(adjustedPrice({ price: 100000, year: 2020, mileage: 50000 }, 2020, 50000)).toBe(100000);
    expect(Math.round(adjustedPrice({ price: 100000, year: 2020, mileage: null }, 2021, null))).toBe(111111);
    expect(adjustedPrice({ price: 100000, year: 2020, mileage: 50000 }, 2020, 70000)).toBe(97000);
  });

  it('needs three comparables and rounds to 500', () => {
    const c = (price: number) => ({ id: 1, title: 'x', price, year: 2020, mileage: null, emirate: 'dubai' });
    expect(estimate([c(50000), c(52000)], 2020, null)).toBeNull();
    expect(estimate([c(50000), c(52000), c(61000), c(55000)], 2020, null)).toMatchObject({ mid: 53500, confidence: 'low' });
  });

  it('falls back from model to make, and validates input', async () => {
    const rows = [1, 2, 3, 4].map((i) => ({ id: i, title: 'Camry', price: 40000 + i * 1000, year: 2019, mileage: 80000, emirate: 'dubai' }));
    const repo = { query: jest.fn().mockResolvedValueOnce([]).mockResolvedValueOnce([]).mockResolvedValueOnce(rows) };
    const r = await carValue(repo as any, { make: 'Toyota', model: 'Camry', year: '2019', mileage: '80000' });
    expect(r.basis).toBe('make');
    expect(r.estimate?.mid).toBeGreaterThan(40000);
    expect(repo.query.mock.calls[0][1]).toEqual(['Toyota', 2017, 2021, 'Camry']);
    await expect(carValue(repo as any, { make: '', year: '2019' })).rejects.toBeInstanceOf(BadRequestException);
    await expect(carValue(repo as any, { make: 'Toyota', year: '1900' })).rejects.toBeInstanceOf(BadRequestException);
  });
});
