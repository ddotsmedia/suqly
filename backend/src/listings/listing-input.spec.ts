import { BadRequestException } from '@nestjs/common';
import { validateListingInput } from './listings.service';

describe('validateListingInput', () => {
  const ok = { title: '  Toyota   Camry 2020 ', category: 'motors', price: '85,000' };

  it('cleans title and price', () => {
    expect(validateListingInput(ok)).toEqual({ title: 'Toyota Camry 2020', price: 85000 });
  });

  it.each([
    [{ ...ok, category: 'pets' }, 'valid category'],
    [{ ...ok, title: 'abc' }, 'at least 5'],
    [{ ...ok, title: 'x'.repeat(201) }, 'at most 200'],
    [{ ...ok, price: -1 }, '0 or more'],
    [{ ...ok, price: 'abc' }, '0 or more'],
    [{ ...ok, price: 1e12 }, 'too high'],
    [{ ...ok, description: 'x'.repeat(5001) }, 'at most 5000'],
  ])('rejects %#', (input, msg) => {
    expect(() => validateListingInput(input)).toThrow(BadRequestException);
    expect(() => validateListingInput(input)).toThrow(msg as string);
  });

  it('checks only sent fields on edit', () => {
    expect(validateListingInput({ price: 10 }, true)).toEqual({ price: 10 });
    expect(() => validateListingInput({ title: 'no' }, true)).toThrow('at least 5');
  });
});
