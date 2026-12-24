import { ForbiddenException } from '@nestjs/common';
import { TradeLicenceService } from './trade-licence.service';
import { needsTradeLicence, asSellerType } from './trade-licence';

const svc = (profile: any) => new TradeLicenceService({ findOne: jest.fn().mockResolvedValue(profile) } as any);

describe('trade licence rules', () => {
  it('only business sellers need a licence; anyone can post jobs; individuals selling own items do not', () => {
    expect(needsTradeLicence('business', 'goods')).toBe(true);
    expect(needsTradeLicence('business', 'jobs')).toBe(true);
    expect(needsTradeLicence('individual', 'jobs')).toBe(false);
    expect(needsTradeLicence('employer', 'jobs')).toBe(false);
    expect(needsTradeLicence('employer', 'goods')).toBe(false);
    expect(needsTradeLicence('individual', 'goods')).toBe(false);
    expect(needsTradeLicence(undefined, 'motors')).toBe(false);
  });

  it('accepts only individual, business or employer', () => {
    expect(asSellerType('business')).toBe('business');
    expect(asSellerType('employer')).toBe('employer');
    expect(asSellerType('admin')).toBeNull();
  });

  it('reports none / pending / approved / rejected', async () => {
    await expect(svc(null).status(1)).resolves.toBe('none');
    await expect(svc({ status: 'pending', licenceFileName: null }).status(1)).resolves.toBe('none');
    await expect(svc({ status: 'pending', licenceFileName: 'tl.pdf' }).status(1)).resolves.toBe('pending');
    await expect(svc({ status: 'rejected', licenceFileName: 'tl.pdf' }).status(1)).resolves.toBe('rejected');
  });

  it('blocks a business seller with no licence or a rejected one', async () => {
    await expect(svc(null).assertCanPost({ id: 1, sellerType: 'business' }, 'goods')).rejects.toBeInstanceOf(ForbiddenException);
    await expect(svc({ status: 'rejected', licenceFileName: 'x' }).assertCanPost({ id: 1, sellerType: 'business' }, 'goods')).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('lets a business post once the licence is uploaded (staff review later)', async () => {
    await expect(svc({ status: 'pending', licenceFileName: 'x' }).assertCanPost({ id: 1, sellerType: 'business' }, 'goods')).resolves.toBeUndefined();
  });

  it('never checks individuals posting non-job ads', async () => {
    const repo = { findOne: jest.fn() };
    await new TradeLicenceService(repo as any).assertCanPost({ id: 1, sellerType: 'individual' }, 'goods');
    expect(repo.findOne).not.toHaveBeenCalled();
  });
});
