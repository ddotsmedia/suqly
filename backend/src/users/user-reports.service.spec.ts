import { BadRequestException, NotFoundException } from '@nestjs/common';
import { UserReportsService } from './user-reports.service';

describe('UserReportsService', () => {
  let users: any;
  let audit: any;
  let service: UserReportsService;
  beforeEach(() => {
    users = { findOne: jest.fn(async ({ where }: any) => (where.id === 9 ? { id: 9, username: 'bob' } : where.id === 8 ? { id: 8, username: 'deleted-8' } : null)) };
    audit = { findOne: jest.fn(async () => null), create: jest.fn((x) => x), save: jest.fn(async (x) => x) };
    service = new UserReportsService(users, audit);
  });

  it('records a report in the audit log', async () => {
    const r = await service.report(1, 9, { reason: 'scam', details: '  wants deposit by transfer  ', listingId: 54 });
    expect(r.success).toBe(true);
    expect(audit.save).toHaveBeenCalledWith(expect.objectContaining({ userId: 1, action: 'user.reported', tableName: 'users', recordId: 9, newValues: { reason: 'scam', details: 'wants deposit by transfer', listingId: 54 } }));
  });

  it('acknowledges a repeat within a day without a second row', async () => {
    audit.findOne.mockResolvedValueOnce({ id: 3 });
    await expect(service.report(1, 9, { reason: 'spam' })).resolves.toMatchObject({ success: true });
    expect(audit.save).not.toHaveBeenCalled();
  });

  it('refuses self, unknown reasons, empty "other", and missing or deleted accounts', async () => {
    await expect(service.report(9, 9, { reason: 'scam' })).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.report(1, 9, { reason: 'hack' })).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.report(1, 9, { reason: 'other', details: '' })).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.report(1, 7, { reason: 'scam' })).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.report(1, 8, { reason: 'scam' })).rejects.toBeInstanceOf(NotFoundException);
  });
});
