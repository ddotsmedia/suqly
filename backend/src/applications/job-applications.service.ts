import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Listing } from '../listings/listing.entity';
import { Notification } from '../notifications/notification.entity';
import { APPLICATION_STATUSES, ApplicationStatus, JobApplication, JobCv, JobProfile, VISA_STATUSES } from './job.entities';

export const CV_MAX_BYTES = 2 * 1024 * 1024;
// Same slugs as the site's emirate list (frontend lib/site.ts).
const EMIRATES = ['dubai', 'abudhabi', 'sharjah', 'ajman', 'umm_al_quwain', 'ras_al_khaimah', 'fujairah', 'al_ain'];
// Statuses the employer can set; "withdrawn" belongs to the applicant, "submitted" to the system.
const EMPLOYER_STATUSES: ApplicationStatus[] = ['viewed', 'shortlisted', 'interview', 'offer', 'rejected'];

// What the applicant is told when the employer moves them to a stage. Other stages send nothing.
const STAGE_NOTICE: Partial<Record<ApplicationStatus, { title: string; body: (job: string) => string }>> = {
  shortlisted: { title: "You've been shortlisted", body: (j) => `Good news: you were shortlisted for "${j}". The employer may message you.` },
  interview: { title: 'Interview invitation', body: (j) => `The employer for "${j}" would like to interview you. Check your messages for the details.` },
  offer: { title: 'Job offer', body: (j) => `The employer for "${j}" wants to make you an offer. Check your messages. Real employers never ask you to pay for a job or visa.` },
  rejected: { title: 'Application update', body: (j) => `The employer for "${j}" has moved forward with other candidates.` },
};

// The screening questions set on a job ad (attributes q1–q3).
export const jobQuestions = (attrs: unknown): string[] =>
  ['q1', 'q2', 'q3'].map((k) => (attrs as Record<string, unknown> | null)?.[k]).filter((q): q is string => typeof q === 'string' && !!q.trim());

const text = (v: unknown, max: number): string | null => {
  if (typeof v !== 'string') return null;
  const t = v.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
  return t || null;
};

// Validates and tidies the profile form. Unknown fields are dropped.
export function cleanProfile(input: any) {
  const fullName = text(input?.fullName, 80);
  if (!fullName || fullName.length < 2) throw new BadRequestException('Enter your full name.');
  const years = input?.experienceYears === '' || input?.experienceYears == null ? null : Number(input.experienceYears);
  if (years !== null && !(Number.isInteger(years) && years >= 0 && years <= 50)) throw new BadRequestException('Years of experience must be between 0 and 50.');
  const emirate = EMIRATES.includes(input?.emirate) ? input.emirate : null;
  const visaStatus = (VISA_STATUSES as readonly string[]).includes(input?.visaStatus) ? input.visaStatus : null;
  const skills = text(input?.skills, 300);
  return { fullName, headline: text(input?.headline, 120), emirate, experienceYears: years, visaStatus, skills, summary: text(input?.summary, 2000) };
}

export const isPdf = (buf: Buffer | undefined) => !!buf && buf.length > 4 && buf.subarray(0, 5).toString('latin1') === '%PDF-';

@Injectable()
export class JobApplicationsService {
  constructor(
    @InjectRepository(JobProfile) private profiles: Repository<JobProfile>,
    @InjectRepository(JobCv) private cvs: Repository<JobCv>,
    @InjectRepository(JobApplication) private applications: Repository<JobApplication>,
    @InjectRepository(Listing) private listings: Repository<Listing>,
    @InjectRepository(Notification) private notifications: Repository<Notification>,
  ) {}

  private notify(userId: number, title: string, body: string) {
    return this.notifications.save(this.notifications.create({ userId, title, body, topic: 'jobs' }));
  }

  private async cvMeta(cvId: number | null) {
    if (!cvId) return null;
    const cv = await this.cvs.findOne({ where: { id: cvId }, select: ['id', 'fileName', 'sizeBytes', 'createdAt'] });
    return cv ? { id: Number(cv.id), fileName: cv.fileName, sizeBytes: cv.sizeBytes, uploadedAt: cv.createdAt } : null;
  }

  // ---- Profile ----

  async getProfile(userId: number) {
    const p = await this.profiles.findOne({ where: { userId } });
    if (!p) return null;
    return { ...p, userId: Number(p.userId), cvId: p.cvId ? Number(p.cvId) : null, cv: await this.cvMeta(p.cvId) };
  }

  async saveProfile(userId: number, input: unknown) {
    const values = cleanProfile(input);
    const existing = await this.profiles.findOne({ where: { userId } });
    await this.profiles.save({ ...(existing ?? {}), ...values, userId });
    return this.getProfile(userId);
  }

  async uploadCv(userId: number, file: { buffer?: Buffer; originalname?: string; size?: number } | undefined) {
    if (!file?.buffer?.length) throw new BadRequestException('Choose a PDF file.');
    if (file.buffer.length > CV_MAX_BYTES) throw new BadRequestException('The CV must be 2 MB or smaller.');
    if (!isPdf(file.buffer)) throw new BadRequestException('The CV must be a PDF file.');
    const profile = await this.profiles.findOne({ where: { userId } });
    if (!profile) throw new BadRequestException('Save your job profile first, then add your CV.');
    const name = (file.originalname ?? 'cv.pdf').replace(/[^\w .()-]+/g, '_').slice(0, 100) || 'cv.pdf';
    const cv = await this.cvs.save(this.cvs.create({ userId, fileName: name.toLowerCase().endsWith('.pdf') ? name : `${name}.pdf`, sizeBytes: file.buffer.length, data: file.buffer }));
    await this.profiles.update({ userId }, { cvId: cv.id });
    await this.pruneCvs(userId);
    return this.getProfile(userId);
  }

  async removeCv(userId: number) {
    await this.profiles.update({ userId }, { cvId: null });
    await this.pruneCvs(userId);
    return this.getProfile(userId);
  }

  // Deletes the person's old CVs that no profile or application still points to.
  private async pruneCvs(userId: number) {
    const [profile, mine, used] = await Promise.all([
      this.profiles.findOne({ where: { userId }, select: ['userId', 'cvId'] }),
      this.cvs.find({ where: { userId }, select: ['id'] }),
      this.applications.find({ where: { applicantId: userId }, select: ['id', 'cvId'] }),
    ]);
    const keep = new Set([profile?.cvId, ...used.map((a) => a.cvId)].filter(Boolean).map(Number));
    const drop = mine.map((c) => Number(c.id)).filter((id) => !keep.has(id));
    if (drop.length) await this.cvs.delete({ id: In(drop) });
  }

  // The CV file, for its owner or an employer it was sent to.
  async downloadCv(viewerId: number, cvId: number) {
    const cv = await this.cvs.findOne({ where: { id: cvId }, select: ['id', 'userId', 'fileName', 'sizeBytes', 'data'] });
    if (!cv) throw new NotFoundException('CV not found');
    const own = Number(cv.userId) === viewerId;
    const sentToViewer = !own && (await this.applications.count({ where: { cvId, employerId: viewerId } })) > 0;
    if (!own && !sentToViewer) throw new NotFoundException('CV not found');
    return { fileName: cv.fileName, data: cv.data };
  }

  // ---- Applying ----

  async apply(userId: number, listingId: number, coverNote: unknown, answersInput?: unknown) {
    const listing = await this.listings.findOne({ where: { id: listingId }, select: ['id', 'userId', 'title', 'category', 'status', 'attributes'] });
    if (!listing || listing.category !== 'jobs') throw new NotFoundException('Job ad not found');
    if (listing.status !== 'active') throw new BadRequestException('This job is no longer taking applications.');
    if (Number(listing.userId) === userId) throw new BadRequestException("You can't apply to your own job ad.");
    const profile = await this.profiles.findOne({ where: { userId } });
    if (!profile) throw new BadRequestException('Create your job profile first.');
    if (!profile.cvId && !profile.summary) throw new BadRequestException('Add your CV or a short summary to your job profile first.');
    const existing = await this.applications.findOne({ where: { listingId, applicantId: userId } });
    if (existing && existing.status !== 'withdrawn') throw new ConflictException('You have already applied for this job.');

    const snapshot = {
      fullName: profile.fullName, headline: profile.headline, emirate: profile.emirate, experienceYears: profile.experienceYears,
      visaStatus: profile.visaStatus, skills: profile.skills, summary: profile.summary,
    };
    const questions = jobQuestions(listing.attributes);
    const given = Array.isArray(answersInput) ? answersInput : [];
    const answers = questions.map((q, i) => ({ q, a: text(given[i], 500) ?? '' }));
    if (answers.some((x) => !x.a)) throw new BadRequestException('Answer every question from the employer.');
    const note = text(coverNote, 1000);
    const fields = { status: 'submitted' as const, coverNote: note, profile: snapshot, cvId: profile.cvId, answers: answers.length ? answers : null };
    const saved = existing
      ? await this.applications.save({ ...existing, ...fields, createdAt: new Date() })
      : await this.applications.save(this.applications.create({ listingId, applicantId: userId, employerId: Number(listing.userId), ...fields }));
    await this.notify(Number(listing.userId), 'New job applicant', `${profile.fullName} applied for "${listing.title}". See applicants from My job applications.`);
    return { id: Number(saved.id), status: saved.status };
  }

  async withdraw(userId: number, id: number) {
    const app = await this.applications.findOne({ where: { id, applicantId: userId } });
    if (!app) throw new NotFoundException('Application not found');
    if (app.status === 'withdrawn') return { id, status: 'withdrawn' };
    await this.applications.update(id, { status: 'withdrawn' });
    return { id, status: 'withdrawn' };
  }

  async myApplicationFor(userId: number, listingId: number) {
    const app = await this.applications.findOne({ where: { listingId, applicantId: userId }, select: ['id', 'status', 'createdAt'] });
    return app ? { id: Number(app.id), status: app.status, appliedAt: app.createdAt } : null;
  }

  // The applicant's side: every job they applied for, newest first.
  async mine(userId: number) {
    const apps = await this.applications.find({ where: { applicantId: userId }, order: { createdAt: 'DESC' }, take: 200 });
    const listings = apps.length
      ? await this.listings.find({ where: { id: In(apps.map((a) => a.listingId)) }, select: ['id', 'title', 'status', 'emirate', 'price', 'currency', 'attributes'] })
      : [];
    const byId = new Map(listings.map((l) => [Number(l.id), l]));
    return apps.map((a) => {
      const l = byId.get(Number(a.listingId));
      return {
        id: Number(a.id), status: a.status, appliedAt: a.createdAt, updatedAt: a.updatedAt, coverNote: a.coverNote,
        interview: a.interviewAt ? { at: a.interviewAt, place: a.interviewPlace, note: a.interviewNote, reply: a.interviewReply } : null,
        myNote: a.applicantNote ?? '', followUpOn: a.followUpOn,
        job: l ? { id: Number(l.id), title: l.title, company: (l.attributes as any)?.company ?? null, emirate: l.emirate, salary: l.price, currency: l.currency, open: l.status === 'active' } : null,
      };
    });
  }

  // The employer's side: applicants across their job ads (or one ad), newest first.
  // Opening the list marks new applications as viewed, so applicants see their CV was seen.
  async received(employerId: number, listingId?: number) {
    const where: any = { employerId };
    if (listingId) where.listingId = listingId;
    const apps = await this.applications.find({ where, order: { createdAt: 'DESC' }, take: 500 });
    const visible = apps.filter((a) => a.status !== 'withdrawn');
    const fresh = visible.filter((a) => a.status === 'submitted').map((a) => a.id);
    if (fresh.length) await this.applications.update({ id: In(fresh), status: 'submitted' }, { status: 'viewed' });

    const [listings, cvs] = await Promise.all([
      visible.length ? this.listings.find({ where: { id: In([...new Set(visible.map((a) => a.listingId))]) }, select: ['id', 'title', 'status'] }) : [],
      visible.some((a) => a.cvId) ? this.cvs.find({ where: { id: In(visible.filter((a) => a.cvId).map((a) => a.cvId)) }, select: ['id', 'fileName', 'sizeBytes'] }) : [],
    ]);
    const listingById = new Map<number, Listing>((listings as Listing[]).map((l) => [Number(l.id), l] as const));
    const cvById = new Map<number, JobCv>((cvs as JobCv[]).map((c) => [Number(c.id), c] as const));
    return visible.map((a) => {
      const l = listingById.get(Number(a.listingId));
      const cv = a.cvId ? cvById.get(Number(a.cvId)) : undefined;
      return {
        id: Number(a.id), status: fresh.includes(a.id) ? 'viewed' : a.status, appliedAt: a.createdAt, coverNote: a.coverNote,
        applicantId: Number(a.applicantId), profile: a.profile, answers: a.answers ?? [], note: a.employerNote ?? '', aiScore: a.aiScore, aiReason: a.aiReason,
        interview: a.interviewAt ? { at: a.interviewAt, place: a.interviewPlace, note: a.interviewNote, reply: a.interviewReply } : null,
        cv: cv ? { id: Number(cv.id), fileName: cv.fileName, sizeBytes: cv.sizeBytes } : null,
        job: l ? { id: Number(l.id), title: l.title, open: l.status === 'active' } : null,
      };
    });
  }

  // message: optional words from the employer, added to the applicant's notification.
  async setStatus(employerId: number, id: number, status: unknown, message?: unknown) {
    if (!EMPLOYER_STATUSES.includes(status as ApplicationStatus)) throw new BadRequestException(`Status must be one of: ${EMPLOYER_STATUSES.join(', ')}`);
    const app = await this.applications.findOne({ where: { id } });
    if (!app || Number(app.employerId) !== employerId) throw new NotFoundException('Application not found');
    if (app.status === 'withdrawn') throw new BadRequestException('The applicant withdrew this application.');
    if (app.status === status) return { id, status };
    await this.applications.update(id, { status: status as ApplicationStatus });
    const notice = STAGE_NOTICE[status as ApplicationStatus];
    if (notice) {
      const l = await this.listings.findOne({ where: { id: app.listingId }, select: ['id', 'title'] });
      const extra = text(message, 500);
      await this.notify(Number(app.applicantId), notice.title, `${notice.body(l?.title ?? 'a job')}${extra ? `\n\nMessage from the employer: ${extra}` : ''}`);
    }
    return { id, status };
  }

  // The same stage for several applicants at once (for example, a polite "not selected" to all).
  async bulkStatus(employerId: number, ids: unknown, status: unknown, message?: unknown) {
    const list = Array.isArray(ids) ? [...new Set(ids.map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 200) : [];
    if (!list.length) throw new BadRequestException('Choose at least one applicant.');
    if (!EMPLOYER_STATUSES.includes(status as ApplicationStatus)) throw new BadRequestException(`Status must be one of: ${EMPLOYER_STATUSES.join(', ')}`);
    let updated = 0;
    for (const id of list) {
      try {
        await this.setStatus(employerId, id, status, message);
        updated++;
      } catch {
        // Withdrawn or someone else's application: skipped.
      }
    }
    return { updated, skipped: list.length - updated };
  }

  // Employer sets (or moves) an interview: the applicant is told the time and place.
  async scheduleInterview(employerId: number, id: number, body: { at?: unknown; place?: unknown; note?: unknown }) {
    const app = await this.applications.findOne({ where: { id } });
    if (!app || Number(app.employerId) !== employerId) throw new NotFoundException('Application not found');
    if (app.status === 'withdrawn') throw new BadRequestException('The applicant withdrew this application.');
    const at = typeof body?.at === 'string' ? new Date(body.at) : null;
    if (!at || Number.isNaN(at.getTime())) throw new BadRequestException('Choose the interview date and time.');
    if (at.getTime() < Date.now() - 60 * 60 * 1000 || at.getTime() > Date.now() + 180 * 86_400_000) throw new BadRequestException('Choose a date within the next 6 months.');
    const place = text(body?.place, 200);
    if (!place) throw new BadRequestException('Enter where the interview is (address, or "Phone" / "Video call").');
    const note = text(body?.note, 500);
    await this.applications.update(id, { status: 'interview', interviewAt: at, interviewPlace: place, interviewNote: note, interviewReply: null });
    const l = await this.listings.findOne({ where: { id: app.listingId }, select: ['id', 'title'] });
    const when = at.toLocaleString('en-GB', { timeZone: 'Asia/Dubai', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    await this.notify(Number(app.applicantId), 'Interview invitation', `Interview for "${l?.title ?? 'a job'}": ${when} (UAE time), ${place}.${note ? ` ${note}` : ''} Confirm or ask to change it from My job applications.`);
    return { id, status: 'interview', interview: { at, place, note, reply: null } };
  }

  // Applicant confirms the interview or asks for another time; the employer is told.
  async replyInterview(userId: number, id: number, reply: unknown, note?: unknown) {
    if (reply !== 'confirmed' && reply !== 'reschedule') throw new BadRequestException('Reply must be confirmed or reschedule.');
    const app = await this.applications.findOne({ where: { id, applicantId: userId } });
    if (!app?.interviewAt) throw new NotFoundException('Interview not found');
    await this.applications.update(id, { interviewReply: reply });
    const l = await this.listings.findOne({ where: { id: app.listingId }, select: ['id', 'title'] });
    const name = String((app.profile as any)?.fullName ?? 'The applicant');
    const extra = text(note, 300);
    await this.notify(
      Number(app.employerId),
      reply === 'confirmed' ? 'Interview confirmed' : 'Interview: new time requested',
      `${name} ${reply === 'confirmed' ? 'confirmed' : 'asked to change'} the interview for "${l?.title ?? 'your job'}".${extra ? ` "${extra}"` : ''}`,
    );
    return { id, reply };
  }

  // .ics calendar file for the interview, for the applicant or the employer.
  async interviewIcs(userId: number, id: number) {
    const app = await this.applications.findOne({ where: { id } });
    if (!app?.interviewAt || (Number(app.applicantId) !== userId && Number(app.employerId) !== userId)) throw new NotFoundException('Interview not found');
    const l = await this.listings.findOne({ where: { id: app.listingId }, select: ['id', 'title'] });
    const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const esc = (v: string) => v.replace(/\\/g, '\\\\').replace(/[,;]/g, (c) => `\\${c}`).replace(/\r?\n/g, '\\n');
    const start = new Date(app.interviewAt);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    return [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Suqly//Jobs//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
      `UID:interview-${app.id}@suqly.com`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`,
      `SUMMARY:${esc(`Interview: ${l?.title ?? 'job'}`)}`, `LOCATION:${esc(app.interviewPlace ?? '')}`,
      `DESCRIPTION:${esc(`${app.interviewNote ?? ''}\nSuqly job ad: https://suqly.com/listings/${app.listingId}`.trim())}`,
      'END:VEVENT', 'END:VCALENDAR', '',
    ].join('\r\n');
  }

  // Applicant's own tracker note and follow-up date (YYYY-MM-DD or empty).
  async setMyNote(userId: number, id: number, body: { note?: unknown; followUpOn?: unknown }) {
    const app = await this.applications.findOne({ where: { id, applicantId: userId }, select: ['id'] });
    if (!app) throw new NotFoundException('Application not found');
    const raw = typeof body?.followUpOn === 'string' ? body.followUpOn : '';
    if (raw && !/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw new BadRequestException('Choose a valid follow-up date.');
    const fields = { applicantNote: text(body?.note, 2000), followUpOn: raw || null };
    await this.applications.update(id, fields);
    return { id, myNote: fields.applicantNote ?? '', followUpOn: fields.followUpOn };
  }

  // Daily: remind applicants whose follow-up date is today (Dubai time), once.
  async sendFollowUps() {
    const today = new Date(Date.now() + 4 * 3600_000).toISOString().slice(0, 10);
    const due = await this.applications.find({ where: { followUpOn: today }, take: 1000 });
    for (const a of due) {
      if (a.status === 'withdrawn' || a.status === 'rejected') continue;
      const l = await this.listings.findOne({ where: { id: a.listingId }, select: ['id', 'title'] });
      await this.notify(Number(a.applicantId), 'Follow-up reminder', `You planned to follow up on "${l?.title ?? 'a job'}" today. You can message the employer from the job ad.`);
    }
    if (due.length) await this.applications.update({ followUpOn: today }, { followUpOn: null });
    return due.length;
  }

  async setNote(employerId: number, id: number, note: unknown) {
    const app = await this.applications.findOne({ where: { id }, select: ['id', 'employerId'] });
    if (!app || Number(app.employerId) !== employerId) throw new NotFoundException('Application not found');
    const value = text(note, 2000);
    await this.applications.update(id, { employerNote: value });
    return { id, note: value ?? '' };
  }

  // Applicant counts per job ad, for the owner's dashboard and ad page.
  async counts(employerId: number, listingIds: number[]) {
    if (!listingIds.length) return {};
    const rows = await this.applications
      .createQueryBuilder('a')
      .select('a.listingId', 'listingId')
      .addSelect('COUNT(*)', 'n')
      .where('a.employerId = :employerId', { employerId })
      .andWhere('a.listingId IN (:...listingIds)', { listingIds })
      .andWhere("a.status <> 'withdrawn'")
      .groupBy('a.listingId')
      .getRawMany();
    return Object.fromEntries(rows.map((r: any) => [Number(r.listingId), Number(r.n)]));
  }

  static readonly statuses = APPLICATION_STATUSES;
}
