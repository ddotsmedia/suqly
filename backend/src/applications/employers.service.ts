import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Listing } from '../listings/listing.entity';
import { Notification } from '../notifications/notification.entity';
import { AuditLog } from '../subscriptions/subscription.entity';
import { User } from '../users/user.entity';
import { EmployerProfile, EmployerStatus, EMPLOYER_STATUSES } from './employer.entity';
import { isPdf } from './job-applications.service';

export const LICENCE_MAX_BYTES = 3 * 1024 * 1024;
const EMIRATES = ['dubai', 'abudhabi', 'sharjah', 'ajman', 'umm_al_quwain', 'ras_al_khaimah', 'fujairah', 'al_ain'];

const text = (v: unknown, max: number): string | null => {
  if (typeof v !== 'string') return null;
  const t = v.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
  return t || null;
};

export const companySlug = (name: string) =>
  name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120) || 'company';

// PDF, JPEG or PNG, judged by the file's first bytes rather than its name.
export function licenceMime(buf: Buffer | undefined): string | null {
  if (!buf || buf.length < 8) return null;
  if (isPdf(buf)) return 'application/pdf';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  return null;
}

const publicView = (p: EmployerProfile) => ({
  slug: p.slug, companyName: p.companyName, emirate: p.emirate, about: p.about, website: p.website, verified: p.status === 'approved',
});

@Injectable()
export class EmployersService {
  constructor(
    @InjectRepository(EmployerProfile) private employers: Repository<EmployerProfile>,
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Listing) private listings: Repository<Listing>,
    @InjectRepository(Notification) private notifications: Repository<Notification>,
    @InjectRepository(AuditLog) private audit: Repository<AuditLog>,
  ) {}

  async mine(userId: number) {
    const p = await this.employers.findOne({ where: { userId } });
    return p
      ? { ...publicView(p), licenceNumber: p.licenceNumber, status: p.status, reviewNote: p.reviewNote, licenceFileName: p.licenceFileName, updatedAt: p.updatedAt }
      : null;
  }

  // Create or update the company profile. Changing the company or licence sends it back for review.
  async submit(userId: number, body: Record<string, unknown>, file?: { buffer?: Buffer; originalname?: string }) {
    const companyName = text(body.companyName, 120);
    const licenceNumber = text(body.licenceNumber, 40);
    if (!companyName || companyName.length < 2) throw new BadRequestException('Enter the company name as on the trade licence.');
    if (!licenceNumber || !/^[A-Za-z0-9\-/ ]{3,40}$/.test(licenceNumber)) throw new BadRequestException('Enter the trade licence number.');
    const emirate = typeof body.emirate === 'string' && EMIRATES.includes(body.emirate) ? body.emirate : null;
    let website = text(body.website, 200);
    if (website && !/^https?:\/\//i.test(website)) website = `https://${website}`;
    if (website && !/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(website)) throw new BadRequestException('Enter a valid website address, or leave it empty.');
    const about = text(body.about, 2000);

    let upload: Pick<EmployerProfile, 'licenceFile' | 'licenceFileName' | 'licenceMime'> | null = null;
    if (file?.buffer?.length) {
      if (file.buffer.length > LICENCE_MAX_BYTES) throw new BadRequestException('The licence file must be 3 MB or smaller.');
      const mime = licenceMime(file.buffer);
      if (!mime) throw new BadRequestException('Upload the trade licence as a PDF, JPG or PNG.');
      upload = { licenceFile: file.buffer, licenceFileName: (file.originalname || 'licence').slice(0, 120), licenceMime: mime };
    }

    const existing = await this.employers.findOne({ where: { userId } });
    if (!existing && !upload) throw new BadRequestException('Upload a copy of your trade licence.');
    const needsReview = !existing || !!upload || existing.companyName !== companyName || existing.licenceNumber !== licenceNumber;
    const slug = existing?.slug ?? (await this.freeSlug(companyName));
    const saved = await this.employers.save({
      ...(existing ?? this.employers.create({ userId })),
      slug, companyName, licenceNumber, emirate, about, website,
      ...(upload ?? {}),
      ...(needsReview ? { status: 'pending' as const, reviewNote: null, reviewedBy: null, reviewedAt: null } : {}),
    });
    if (needsReview) await this.users.update(userId, { employerVerified: false });
    return this.mine(Number(saved.userId));
  }

  private async freeSlug(name: string) {
    const base = companySlug(name);
    for (let i = 0; i < 50; i++) {
      const slug = i ? `${base}-${i + 1}` : base;
      if (!(await this.employers.count({ where: { slug } }))) return slug;
    }
    return `${base}-${Date.now().toString(36)}`;
  }

  // Public company page: approved companies only, with their live job ads.
  async company(slug: string) {
    const p = await this.employers.findOne({ where: { slug, status: 'approved' } });
    if (!p) throw new NotFoundException('Company not found');
    const jobs = await this.listings.find({
      where: { userId: p.userId, category: 'jobs', status: 'active' },
      relations: ['images', 'user'],
      order: { publishedAt: 'DESC' },
      take: 100,
    });
    return { ...publicView(p), jobs };
  }

  // Approved companies with how many live jobs each has, busiest first.
  async companies() {
    const rows: any[] = await this.employers.query(
      `SELECT e.slug, e."companyName", e.emirate, count(l.id)::int AS jobs
         FROM employer_profiles e
         LEFT JOIN listings l ON l."userId" = e."userId" AND l.category = 'jobs' AND l.status = 'active'
        WHERE e.status = 'approved'
        GROUP BY e.id ORDER BY jobs DESC, e."companyName" ASC LIMIT 500`,
    );
    return rows.map((r) => ({ slug: r.slug, companyName: r.companyName, emirate: r.emirate, jobs: Number(r.jobs) }));
  }

  // Slug of an approved company for a user, so a job ad can link to it.
  async slugForUser(userId: number) {
    const p = await this.employers.findOne({ where: { userId, status: 'approved' }, select: ['slug', 'companyName'] });
    return p ? { slug: p.slug, companyName: p.companyName } : null;
  }

  // ---- Staff review ----

  async queue(status: unknown) {
    const where = EMPLOYER_STATUSES.includes(status as EmployerStatus) ? { status: status as EmployerStatus } : {};
    const rows = await this.employers.find({ where, order: { updatedAt: 'DESC' }, take: 200 });
    const users = rows.length ? await this.users.find({ where: rows.map((r) => ({ id: r.userId })), select: ['id', 'displayName', 'email', 'phone', 'sellerType'] }) : [];
    const byId = new Map(users.map((u) => [Number(u.id), u]));
    return rows.map((r) => {
      const u = byId.get(Number(r.userId));
      return {
        id: Number(r.id), userId: Number(r.userId), slug: r.slug, companyName: r.companyName, licenceNumber: r.licenceNumber, emirate: r.emirate,
        website: r.website, about: r.about, status: r.status, reviewNote: r.reviewNote, licenceFileName: r.licenceFileName, updatedAt: r.updatedAt,
        user: u ? { id: Number(u.id), name: u.displayName, email: u.email, phone: u.phone, sellerType: u.sellerType ?? 'individual' } : null,
      };
    });
  }

  async licence(id: number) {
    const p = await this.employers.findOne({ where: { id }, select: ['id', 'licenceFile', 'licenceFileName', 'licenceMime'] });
    if (!p?.licenceFile) throw new NotFoundException('No licence file');
    return { data: p.licenceFile, fileName: p.licenceFileName ?? 'licence', mime: p.licenceMime ?? 'application/octet-stream' };
  }

  async review(actor: { id: number }, id: number, decision: 'approved' | 'rejected', note?: unknown) {
    const p = await this.employers.findOne({ where: { id } });
    if (!p) throw new NotFoundException('Employer not found');
    const reason = text(note, 300);
    if (decision === 'rejected' && (!reason || reason.length < 3)) throw new BadRequestException('Give a reason (shown to the employer).');
    const old = p.status;
    await this.employers.update(id, { status: decision, reviewNote: decision === 'rejected' ? reason : null, reviewedBy: actor.id, reviewedAt: new Date() });
    await this.users.update(p.userId, { employerVerified: decision === 'approved' });
    // A rejected licence pauses a business seller's live ads (they need a licence to sell). Employers and
    // individuals only lose the badge: anyone may post job ads. A valid licence lets them publish again.
    let paused = 0;
    if (decision === 'rejected') {
      const owner = await this.users.findOne({ where: { id: p.userId }, select: ['id', 'sellerType'] });
      if (owner?.sellerType === 'business') {
        paused = (await this.listings.update({ userId: p.userId, status: 'active' }, { status: 'paused' })).affected ?? 0;
      }
    }
    await this.notifications.save(this.notifications.create({
      userId: Number(p.userId),
      topic: 'jobs',
      title: decision === 'approved' ? 'Your company is verified' : 'Company verification not approved',
      body: decision === 'approved'
        ? `${p.companyName} now shows a "Verified employer" badge on your job ads, and has a company page on Suqly.`
        : `We could not verify ${p.companyName}. Reason: ${reason}.${paused ? ` ${paused} ad${paused === 1 ? ' was' : 's were'} paused.` : ''} You can update the details and upload the licence again.`,
    }));
    await this.audit.save(this.audit.create({
      userId: actor.id, action: decision === 'approved' ? 'employer.approve' : 'employer.reject', tableName: 'employer_profiles', recordId: id,
      oldValues: { status: old }, newValues: { status: decision, companyName: p.companyName, licenceNumber: p.licenceNumber, note: reason, pausedAds: paused },
    }));
    return { id, status: decision, pausedAds: paused };
  }
}
