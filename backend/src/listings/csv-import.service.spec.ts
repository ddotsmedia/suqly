import { BadRequestException } from '@nestjs/common';
import { CsvImportService, normaliseRow, rowProblem } from './csv-import.service';

const csv = (rows: string[]) => Buffer.from(rows.join('\n'));
const HEAD = 'Title,Category,Price,Emirate,Condition,Make,Model,Year,Transmission';

describe('bulk upload (CSV)', () => {
  it('normalises spreadsheet-style values', () => {
    const d = normaliseRow({ ' Title ': 'Nissan Patrol 2019', Category: 'Motors', Price: '120,000', Emirate: 'Abu Dhabi', Condition: 'Like new', Transmission: 'Automatic', Make: 'Nissan', Year: '2019' });
    expect(d).toMatchObject({ title: 'Nissan Patrol 2019', category: 'motors', price: '120,000', emirate: 'abudhabi', condition: 'like-new', attributes: { make: 'Nissan', year: '2019', transmission: 'automatic' } });
    expect(rowProblem(d)).toBeNull();
  });

  it('explains what is wrong with a row', () => {
    expect(rowProblem(normaliseRow({ title: 'Car', category: 'motors', emirate: 'dubai' }))).toMatch(/at least 5/);
    expect(rowProblem(normaliseRow({ title: 'A good car', category: 'cars', emirate: 'dubai' }))).toMatch(/category/i);
    expect(rowProblem(normaliseRow({ title: 'A good car', category: 'motors', emirate: 'oman' }))).toMatch(/Emirate must be/);
    expect(rowProblem(normaliseRow({ title: 'A good car', category: 'motors', emirate: 'dubai', year: '1850' }))).toMatch(/year/);
  });

  it('creates valid rows as drafts and reports the others by row number', async () => {
    const listings = { create: jest.fn(async (_u: number, d: any) => ({ id: d.title.length })), publish: jest.fn() };
    const s = new CsvImportService(listings as any);
    const r = await s.importListings(csv([HEAD, 'Toyota Camry 2020,motors,55000,dubai,used,Toyota,Camry,2020,automatic', 'Bad,motors,1,dubai,,,,,']), 7);
    expect(r.total).toBe(2);
    expect(r.created).toEqual([{ row: 2, id: 17, status: 'draft' }]);
    expect(r.problems).toEqual([{ row: 3, error: expect.stringMatching(/at least 5/) }]);
    expect(listings.publish).not.toHaveBeenCalled();
  });

  it('publishes when asked, and keeps the draft if publishing fails', async () => {
    const listings = { create: jest.fn(async () => ({ id: 1 })), publish: jest.fn(async () => { throw new Error('Add a title'); }) };
    const r = await new CsvImportService(listings as any).importListings(csv([HEAD, 'Toyota Camry 2020,motors,55000,dubai,used,,,,']), 7, true);
    expect(r.created[0].status).toBe('draft');
    expect(r.problems[0].error).toMatch(/Saved as a draft/);
  });

  it('refuses empty and oversized files', async () => {
    const s = new CsvImportService({} as any);
    await expect(s.check(csv([HEAD]))).rejects.toBeInstanceOf(BadRequestException);
    const many = [HEAD, ...Array.from({ length: 101 }, (_, i) => `Item number ${i},goods,10,dubai,used,,,,`)];
    await expect(s.check(csv(many))).rejects.toThrow(/Up to 100/);
  });

  it('template parses back without problems', async () => {
    const s = new CsvImportService({} as any);
    const r = await s.check(Buffer.from(s.generateTemplate()));
    expect(r.problems).toEqual([]);
    expect(r.valid).toHaveLength(3);
  });
});
