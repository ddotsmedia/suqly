import { BadRequestException, NotFoundException } from '@nestjs/common';
import { companySlug, EmployersService, licenceMime } from './employers.service';

const repo = (o: Record<string, any> = {}) => ({
  findOne: jest.fn(async () => null), find: jest.fn(async () => []), count: jest.fn(async () => 0),
  save: jest.fn(async (x: any) => ({ id: 1, ...x })), create: jest.fn((x: any) => x), update: jest.fn(async () => ({})), query: jest.fn(async () => []), ...o,
});
const pdf = Buffer.from('%PDF-1.4 test file');
const setup = (existing: any = null) => {
  const employers = repo({ findOne: jest.fn(async () => existing) });
  const users = repo(); const listings = repo(); const notifications = repo(); const audit = repo();
  return { service: new EmployersService(employers as any, users as any, listings as any, notifications as any, audit as any), employers, users, listings, notifications, audit };
};

describe('EmployersService', () => {
  it('makes URL-safe slugs and checks licence files by their bytes', () => {
    expect(companySlug('Al Noor Trading L.L.C.')).toBe('al-noor-trading-l-l-c');
    expect(licenceMime(pdf)).toBe('application/pdf');
    expect(licenceMime(Buffer.from([0xff, 0xd8, 0xff, 0, 0, 0, 0, 0, 0]))).toBe('image/jpeg');
    expect(licenceMime(Buffer.from('MZ not a licence'))).toBeNull();
  });

  it('needs a name, licence number and file for a first submission', async () => {
    const { service } = setup();
    await expect(service.submit(1, { companyName: 'Acme', licenceNumber: '123456' })).rejects.toThrow(BadRequestException);
    await expect(service.submit(1, { companyName: '', licenceNumber: '123456' }, { buffer: pdf })).rejects.toThrow(BadRequestException);
    await expect(service.submit(1, { companyName: 'Acme', licenceNumber: '123456' }, { buffer: Buffer.from('MZ.exe file') })).rejects.toThrow(/PDF, JPG or PNG/);
  });

  it('a new or changed licence goes back to review and removes the badge', async () => {
    const { service, employers, users } = setup({ id: 1, userId: 1, slug: 'acme', companyName: 'Acme', licenceNumber: '111', status: 'approved' });
    await service.submit(1, { companyName: 'Acme', licenceNumber: '222' });
    expect(employers.save).toHaveBeenCalledWith(expect.objectContaining({ status: 'pending', slug: 'acme' }));
    expect(users.update).toHaveBeenCalledWith(1, { employerVerified: false });
  });

  it('editing only the about text keeps the verified status', async () => {
    const { service, employers, users } = setup({ id: 1, userId: 1, slug: 'acme', companyName: 'Acme', licenceNumber: '111', status: 'approved' });
    await service.submit(1, { companyName: 'Acme', licenceNumber: '111', about: 'We build things' });
    expect(employers.save).toHaveBeenCalledWith(expect.not.objectContaining({ status: 'pending' }));
    expect(users.update).not.toHaveBeenCalled();
  });

  it('approval sets the badge, notifies and audits; rejection needs a reason', async () => {
    const { service, users, notifications, audit } = setup({ id: 5, userId: 9, companyName: 'Acme', licenceNumber: '111', status: 'pending' });
    await expect(service.review({ id: 2 }, 5, 'rejected', '')).rejects.toThrow(BadRequestException);
    await service.review({ id: 2 }, 5, 'approved');
    expect(users.update).toHaveBeenCalledWith(9, { employerVerified: true });
    expect(notifications.create).toHaveBeenCalledWith(expect.objectContaining({ userId: 9, title: 'Your company is verified' }));
    expect(audit.create).toHaveBeenCalledWith(expect.objectContaining({ action: 'employer.approve', recordId: 5 }));
  });

  it('company pages only exist for approved companies', async () => {
    const { service } = setup(null);
    await expect(service.company('acme')).rejects.toThrow(NotFoundException);
  });

  it('a rejected licence pauses all live ads of a business seller', async () => {
    const { service, users, listings } = setup({ id: 5, userId: 9, companyName: 'Acme', licenceNumber: '111', status: 'pending' });
    users.findOne.mockResolvedValue({ id: 9, sellerType: 'business' } as any);
    listings.update.mockResolvedValue({ affected: 3 } as any);
    const r = await service.review({ id: 2 }, 5, 'rejected', 'Licence expired');
    expect(listings.update).toHaveBeenCalledWith({ userId: 9, status: 'active' }, { status: 'paused' });
    expect(r.pausedAds).toBe(3);
  });

  it('a rejected employer licence only removes the badge; job ads stay live', async () => {
    const { service, users, listings } = setup({ id: 5, userId: 9, companyName: 'Acme', licenceNumber: '111', status: 'pending' });
    users.findOne.mockResolvedValue({ id: 9, sellerType: 'employer' } as any);
    const r = await service.review({ id: 2 }, 5, 'rejected', 'Licence expired');
    expect(listings.update).not.toHaveBeenCalled();
    expect(r.pausedAds).toBe(0);
  });

  it('approval pauses nothing', async () => {
    const { service, listings } = setup({ id: 5, userId: 9, companyName: 'Acme', licenceNumber: '111', status: 'pending' });
    await service.review({ id: 2 }, 5, 'approved');
    expect(listings.update).not.toHaveBeenCalled();
  });
});
