import { BadRequestException } from '@nestjs/common';
import { BatchOperationsService, nextBatchStatus, normaliseIds, pickBatchEdit } from './batch-operations.service';

describe('batch operations', () => {
  it('validates and de-duplicates ids', () => {
    expect(normaliseIds([3, '3', 4], 10)).toEqual([3, 4]);
    expect(() => normaliseIds([], 10)).toThrow(BadRequestException);
    expect(() => normaliseIds('1,2', 10)).toThrow(BadRequestException);
    expect(() => normaliseIds([1, -2], 10)).toThrow(/Invalid listing id/);
    expect(() => normaliseIds([1, 2, 3], 2)).toThrow(/Maximum 2/);
  });

  it('only lets a batch edit change price, emirate, community and description', () => {
    const out = pickBatchEdit({ price: '950', emirate: 'sharjah', status: 'active', userId: 1, moderationNotes: 'x', community: ' Al Nahda ' });
    expect(out).toEqual({ price: 950, emirate: 'sharjah', community: 'Al Nahda' });
    expect(() => pickBatchEdit({ status: 'active' })).toThrow(/No updates/);
    expect(() => pickBatchEdit({ emirate: 'abu-dhabi' })).toThrow(/Invalid emirate/);
    expect(() => pickBatchEdit({ price: -5 })).toThrow(/Invalid price/);
  });

  it('never activates drafts, ads under review or ads held by moderation', () => {
    expect(nextBatchStatus('active', 'paused')).toBe('paused');
    expect(nextBatchStatus('active', 'inactive')).toBe('paused');
    expect(nextBatchStatus('paused', 'active')).toBe('active');
    expect(nextBatchStatus('paused', 'sold')).toBe('sold');
    for (const held of ['draft', 'pending_review', 'on_hold', 'expired', 'sold']) expect(nextBatchStatus(held, 'active')).toBeNull();
  });

  it('loads only the requested listings and skips other users and held ads', async () => {
    const rows = [
      { id: 1, userId: 7, status: 'active' },
      { id: 2, userId: 8, status: 'active' },
      { id: 3, userId: 7, status: 'on_hold' },
    ];
    const repo = { find: jest.fn(async () => rows), save: jest.fn(async (l: any) => l) };
    const service = new BatchOperationsService(repo as any, {} as any);
    const r = await service.batchStatusChange([1, 2, 3], 'paused', 7);
    const where = (repo.find.mock.calls[0] as any)[0].where;
    expect(where.id._value ?? where.id.value).toEqual([1, 2, 3]);
    expect(r.updated_count).toBe(1);
    expect(r.errors?.map((e) => e.listingId)).toEqual([2, 3]);
    expect(rows[0].status).toBe('paused');
    expect(rows[2].status).toBe('on_hold');
  });

  it('strips forbidden fields from a batch edit before saving', async () => {
    const row: any = { id: 1, userId: 7, status: 'on_hold', price: 10 };
    const repo = { find: jest.fn(async () => [row]), save: jest.fn(async (l: any) => l) };
    const service = new BatchOperationsService(repo as any, {} as any);
    await service.batchEdit([1], { price: 20, status: 'active', userId: 99 } as any, 7);
    expect(row).toMatchObject({ price: 20, status: 'on_hold', userId: 7 });
  });
});
