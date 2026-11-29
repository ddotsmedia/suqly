import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { cleanProfile, isPdf, JobApplicationsService } from './job-applications.service';

const repo = (overrides: Record<string, any> = {}) => ({
  findOne: jest.fn(async () => null),
  find: jest.fn(async () => []),
  count: jest.fn(async () => 0),
  save: jest.fn(async (x: any) => ({ id: 1, ...x })),
  create: jest.fn((x: any) => x),
  update: jest.fn(async () => ({ affected: 1 })),
  delete: jest.fn(async () => ({})),
  ...overrides,
});

const setup = (o: { profile?: any; listing?: any; existing?: any; cv?: any; sentCount?: number; apps?: any[] } = {}) => {
  const profiles = repo({ findOne: jest.fn(async () => o.profile ?? null) });
  const cvs = repo({ findOne: jest.fn(async () => o.cv ?? null) });
  const applications = repo({
    findOne: jest.fn(async () => o.existing ?? null),
    count: jest.fn(async () => o.sentCount ?? 0),
    find: jest.fn(async () => o.apps ?? []),
  });
  const listings = repo({ findOne: jest.fn(async () => o.listing ?? null) });
  const notifications = repo();
  const service = new JobApplicationsService(profiles as any, cvs as any, applications as any, listings as any, notifications as any);
  return { service, profiles, cvs, applications, listings, notifications };
};

const job = { id: 10, userId: '7', title: 'Accountant', category: 'jobs', status: 'active' };
const profile = { userId: 3, fullName: 'Asha Nair', summary: 'Five years in audit', cvId: 4 };

describe('cleanProfile', () => {
  it('keeps known fields, tidies text, drops unknown values', () => {
    expect(cleanProfile({ fullName: '  Asha   Nair ', experienceYears: '5', emirate: 'dubai', visaStatus: 'own_visa', skills: 'Excel, SAP', evil: 1 })).toEqual({
      fullName: 'Asha Nair', headline: null, emirate: 'dubai', experienceYears: 5, visaStatus: 'own_visa', skills: 'Excel, SAP', summary: null,
    });
    expect(cleanProfile({ fullName: 'Asha', emirate: 'paris', visaStatus: 'x' })).toMatchObject({ emirate: null, visaStatus: null, experienceYears: null });
  });
  it('needs a name and a sensible number of years', () => {
    expect(() => cleanProfile({})).toThrow(BadRequestException);
    expect(() => cleanProfile({ fullName: 'Asha', experienceYears: 70 })).toThrow(/between 0 and 50/);
  });
});

describe('isPdf', () => {
  it('checks the PDF signature, not the file name', () => {
    expect(isPdf(Buffer.from('%PDF-1.7 ...'))).toBe(true);
    expect(isPdf(Buffer.from('<html>'))).toBe(false);
    expect(isPdf(undefined)).toBe(false);
  });
});

describe('JobApplicationsService.apply', () => {
  it('applies with a snapshot of the profile and tells the employer', async () => {
    const { service, applications, notifications } = setup({ profile, listing: job });
    await expect(service.apply(3, 10, '  I can start at once ')).resolves.toMatchObject({ status: 'submitted' });
    expect(applications.save).toHaveBeenCalledWith(expect.objectContaining({ listingId: 10, applicantId: 3, employerId: 7, cvId: 4, coverNote: 'I can start at once', profile: expect.objectContaining({ fullName: 'Asha Nair' }) }));
    expect(notifications.save).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, title: 'New job applicant' }));
  });

  it('refuses non-job ads, closed jobs, own ads, missing or empty profiles and repeats', async () => {
    await expect(setup({ profile, listing: { ...job, category: 'goods' } }).service.apply(3, 10, '')).rejects.toBeInstanceOf(NotFoundException);
    await expect(setup({ profile, listing: { ...job, status: 'expired' } }).service.apply(3, 10, '')).rejects.toThrow(/no longer taking/);
    await expect(setup({ profile, listing: job }).service.apply(7, 10, '')).rejects.toThrow(/own job ad/);
    await expect(setup({ listing: job }).service.apply(3, 10, '')).rejects.toThrow(/job profile first/);
    await expect(setup({ profile: { ...profile, cvId: null, summary: null }, listing: job }).service.apply(3, 10, '')).rejects.toThrow(/CV or a short summary/);
    await expect(setup({ profile, listing: job, existing: { id: 2, status: 'viewed' } }).service.apply(3, 10, '')).rejects.toBeInstanceOf(ConflictException);
  });

  it('lets someone apply again after withdrawing', async () => {
    const { service, applications } = setup({ profile, listing: job, existing: { id: 2, status: 'withdrawn', listingId: 10, applicantId: 3 } });
    await expect(service.apply(3, 10, '')).resolves.toMatchObject({ id: 2, status: 'submitted' });
    expect(applications.create).not.toHaveBeenCalled();
  });
});

describe('JobApplicationsService employer actions', () => {
  it('only the employer can change a status; shortlisting notifies the applicant', async () => {
    const app = { id: 5, employerId: '7', applicantId: '3', listingId: 10, status: 'viewed' };
    const { service, applications, notifications } = setup({ existing: app, listing: job });
    await expect(service.setStatus(8, 5, 'shortlisted')).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.setStatus(7, 5, 'submitted')).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.setStatus(7, 5, 'shortlisted')).resolves.toEqual({ id: 5, status: 'shortlisted' });
    expect(applications.update).toHaveBeenCalledWith(5, { status: 'shortlisted' });
    expect(notifications.save).toHaveBeenCalledWith(expect.objectContaining({ userId: 3, title: "You've been shortlisted" }));
  });

  it('cannot act on a withdrawn application', async () => {
    const { service } = setup({ existing: { id: 5, employerId: '7', status: 'withdrawn' } });
    await expect(service.setStatus(7, 5, 'rejected')).rejects.toThrow(/withdrew/);
  });

  it('opening the applicant list marks new applications viewed and hides withdrawn ones', async () => {
    const apps = [
      { id: 1, listingId: 10, applicantId: 3, status: 'submitted', profile: {}, cvId: null },
      { id: 2, listingId: 10, applicantId: 4, status: 'withdrawn', profile: {}, cvId: null },
    ];
    const { service, applications } = setup({ apps });
    const out = await service.received(7);
    expect(out.map((a) => [a.id, a.status])).toEqual([[1, 'viewed']]);
    expect(applications.update).toHaveBeenCalledWith(expect.objectContaining({ status: 'submitted' }), { status: 'viewed' });
  });
});

describe('JobApplicationsService.downloadCv', () => {
  const cv = { id: 4, userId: '3', fileName: 'asha.pdf', data: Buffer.from('%PDF-') };
  it('lets the owner and employers it was sent to download it, nobody else', async () => {
    await expect(setup({ cv }).service.downloadCv(3, 4)).resolves.toMatchObject({ fileName: 'asha.pdf' });
    await expect(setup({ cv, sentCount: 1 }).service.downloadCv(7, 4)).resolves.toMatchObject({ fileName: 'asha.pdf' });
    await expect(setup({ cv, sentCount: 0 }).service.downloadCv(9, 4)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects files that are not PDFs or too large', async () => {
    const { service } = setup({ profile });
    await expect(service.uploadCv(3, { buffer: Buffer.from('MZ...'), originalname: 'cv.pdf' })).rejects.toThrow(/PDF/);
    await expect(service.uploadCv(3, { buffer: Buffer.alloc(3 * 1024 * 1024, 1) })).rejects.toThrow(/2 MB/);
  });
});

describe('JobApplicationsService screening questions and pipeline', () => {
  const withQs = { ...job, attributes: { q1: 'Do you have a UAE driving licence?', q2: 'Notice period?' } };

  it('needs an answer to every screening question and stores them with the question', async () => {
    const { service, applications } = setup({ profile, listing: withQs });
    await expect(service.apply(3, 10, '', ['Yes'])).rejects.toThrow(BadRequestException);
    await service.apply(3, 10, '', ['Yes', '1 month']);
    expect(applications.save).toHaveBeenCalledWith(expect.objectContaining({
      answers: [{ q: 'Do you have a UAE driving licence?', a: 'Yes' }, { q: 'Notice period?', a: '1 month' }],
    }));
  });

  it('interview and offer stages notify the applicant, with the employer message', async () => {
    const { service, notifications } = setup({ existing: { id: 5, employerId: '7', applicantId: '3', listingId: 10, status: 'shortlisted' }, listing: job });
    await service.setStatus(7, 5, 'interview', 'Tuesday 10am at our office');
    expect(notifications.create).toHaveBeenCalledWith(expect.objectContaining({ userId: 3, title: 'Interview invitation', body: expect.stringContaining('Tuesday 10am') }));
  });

  it('bulk status skips applications that are not the employer’s', async () => {
    const { service, applications } = setup({ listing: job });
    (applications.findOne as jest.Mock).mockImplementation(async ({ where }: any) => (where.id === 1 ? { id: 1, employerId: '7', applicantId: '3', listingId: 10, status: 'viewed' } : { id: 2, employerId: '99', status: 'viewed' }));
    expect(await service.bulkStatus(7, [1, 2], 'rejected', 'Thank you for applying')).toEqual({ updated: 1, skipped: 1 });
  });

  it('only the employer can write a private note', async () => {
    const { service, applications } = setup({ existing: { id: 5, employerId: '7' } });
    await expect(service.setNote(8, 5, 'x')).rejects.toThrow(NotFoundException);
    expect(await service.setNote(7, 5, '  Strong Excel  ')).toEqual({ id: 5, note: 'Strong Excel' });
    expect(applications.update).toHaveBeenCalledWith(5, { employerNote: 'Strong Excel' });
  });
});

describe('JobApplicationsService interviews and tracker', () => {
  const app = { id: 5, employerId: '7', applicantId: '3', listingId: 10, status: 'shortlisted', profile: { fullName: 'Asha' } };

  it('schedules an interview, moves the stage and tells the applicant the UAE time and place', async () => {
    const { service, applications, notifications } = setup({ existing: app, listing: job });
    const at = new Date(Date.now() + 2 * 86_400_000).toISOString();
    await expect(service.scheduleInterview(7, 5, { at, place: '' })).rejects.toThrow(BadRequestException);
    await expect(service.scheduleInterview(8, 5, { at, place: 'Office' })).rejects.toThrow(NotFoundException);
    await service.scheduleInterview(7, 5, { at, place: 'Office 204, Al Quoz', note: 'Bring your Emirates ID' });
    expect(applications.update).toHaveBeenCalledWith(5, expect.objectContaining({ status: 'interview', interviewPlace: 'Office 204, Al Quoz', interviewReply: null }));
    expect(notifications.create).toHaveBeenCalledWith(expect.objectContaining({ userId: 3, body: expect.stringContaining('Office 204, Al Quoz') }));
  });

  it('only the applicant or employer can download the calendar file', async () => {
    const { service } = setup({ existing: { ...app, interviewAt: new Date('2026-12-03T06:00:00Z'), interviewPlace: 'Al Quoz; gate 2' }, listing: job });
    const ics = await service.interviewIcs(3, 5);
    expect(ics).toContain('DTSTART:20261203T060000Z');
    expect(ics).toContain('LOCATION:Al Quoz\\; gate 2');
    await expect(service.interviewIcs(99, 5)).rejects.toThrow(NotFoundException);
  });

  it('the applicant can confirm, and the employer is told', async () => {
    const { service, notifications } = setup({ existing: { ...app, interviewAt: new Date() }, listing: job });
    await service.replyInterview(3, 5, 'confirmed');
    expect(notifications.create).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, title: 'Interview confirmed' }));
    await expect(service.replyInterview(3, 5, 'maybe')).rejects.toThrow(BadRequestException);
  });

  it('saves the applicant’s own note and checks the follow-up date', async () => {
    const { service, applications } = setup({ existing: { id: 5 } });
    await expect(service.setMyNote(3, 5, { followUpOn: 'next week' })).rejects.toThrow(BadRequestException);
    expect(await service.setMyNote(3, 5, { note: 'Called HR', followUpOn: '2026-12-05' })).toEqual({ id: 5, myNote: 'Called HR', followUpOn: '2026-12-05' });
    expect(applications.update).toHaveBeenCalledWith(5, { applicantNote: 'Called HR', followUpOn: '2026-12-05' });
  });
});
