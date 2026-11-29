import { BadRequestException, ForbiddenException, HttpException, HttpStatus, Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import Anthropic from '@anthropic-ai/sdk';
import { In, Like, MoreThanOrEqual, Repository } from 'typeorm';
import { AiUsage } from './ai-usage.entity';
import { AiDraftService } from './ai-draft.service';
import { costUsd } from './ai-draft';
import {
  COVER_SYSTEM, CV_REVIEW_SYSTEM, MATCH_SYSTEM, PREP_SYSTEM, RANK_SYSTEM, READ_CV_SYSTEM, SUMMARY_SYSTEM, WRITE_AD_SYSTEM,
  parseCover, parseCvProfile, parseCvReview, parseMatch, parsePrep, parseRanking, parseSummary, parseWrittenAd, tag, tidy,
} from './job-ai';
import { Listing } from '../listings/listing.entity';
import { JobApplication, JobCv, JobProfile } from '../applications/job.entities';
import { jobQuestions } from '../applications/job-applications.service';

type Content = Anthropic.MessageParam['content'];

// AI helpers for jobs (Claude Haiku via AI_MODEL). They share the monthly AI spending cap with
// "Start from photos" and have their own daily limit per member (AI_JOB_TOOLS_PER_DAY, default 30).
// A CV is only sent when its owner presses the button; applicant data only when the employer does.
@Injectable()
export class JobAiService {
  private readonly log = new Logger(JobAiService.name);
  private client: Anthropic | null = null;
  private summaries = new Map<string, unknown>();

  constructor(
    private readonly core: AiDraftService,
    @InjectRepository(AiUsage) private readonly usage: Repository<AiUsage>,
    @InjectRepository(Listing) private readonly listings: Repository<Listing>,
    @InjectRepository(JobProfile) private readonly profiles: Repository<JobProfile>,
    @InjectRepository(JobCv) private readonly cvs: Repository<JobCv>,
    @InjectRepository(JobApplication) private readonly applications: Repository<JobApplication>,
  ) {}

  private get perDay() {
    const n = Number(process.env.AI_JOB_TOOLS_PER_DAY);
    return Number.isFinite(n) && n > 0 && String(process.env.AI_JOB_TOOLS_PER_DAY).trim() !== '' ? n : 30;
  }

  private async ask<T>(userId: number, feature: string, system: string, content: Content, maxTokens: number, parse: (t: string) => T | null): Promise<T> {
    if (!this.core.enabled) throw new ServiceUnavailableException('AI help is not available right now.');
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const used = await this.usage.count({ where: { userId, feature: Like('job_%'), createdAt: MoreThanOrEqual(since) } });
    if (used >= this.perDay) throw new HttpException(`You've used AI help ${this.perDay} times today. Try again tomorrow.`, HttpStatus.TOO_MANY_REQUESTS);
    const s = this.core.settings;
    if ((await this.core.monthSpend()).usd >= s.monthlyCapUsd) throw new ServiceUnavailableException('AI help is paused for this month.');

    this.client ??= new Anthropic({ apiKey: s.key });
    let res: Anthropic.Message;
    try {
      res = await this.client.messages.create({ model: s.model, max_tokens: maxTokens, system, messages: [{ role: 'user', content }] });
    } catch (e) {
      this.log.warn(`AI ${feature} failed: ${(e as Error).message}`);
      throw new ServiceUnavailableException('AI help could not answer right now. Try again later.');
    }
    const text = res.content.map((b) => (b.type === 'text' ? b.text : '')).join('');
    const out = parse(text);
    const inTok = res.usage?.input_tokens ?? 0;
    const outTok = res.usage?.output_tokens ?? 0;
    await this.usage.save(this.usage.create({ userId, feature, model: s.model, inputTokens: inTok, outputTokens: outTok, costUsd: String(costUsd(inTok, outTok, s.inPerM, s.outPerM)), ok: !!out }));
    if (!out) throw new ServiceUnavailableException('AI help gave an unclear answer. Try again.');
    return out;
  }

  private async job(listingId: number) {
    const l = await this.listings.findOne({ where: { id: listingId }, select: ['id', 'userId', 'title', 'description', 'category', 'status', 'emirate', 'price', 'attributes', 'updatedAt'] });
    if (!l || l.category !== 'jobs') throw new NotFoundException('Job ad not found');
    return l;
  }

  private adText(l: Listing) {
    const a = (l.attributes ?? {}) as Record<string, unknown>;
    const facts = [
      `Title: ${l.title}`, l.emirate && `Emirate: ${l.emirate}`, Number(l.price) > 0 && `Salary from: AED ${Number(l.price)} / month`,
      a.salaryMax && `Salary up to: AED ${a.salaryMax}`, a.company && `Company: ${a.company}`, a.jobType && `Job type: ${a.jobType}`,
      a.experience && `Experience: ${a.experience}`, a.workMode && `Work: ${a.workMode}`, a.visa === true && 'Visa provided',
      ...jobQuestions(a).map((q) => `Employer question: ${q}`),
    ].filter(Boolean);
    return tag('ad', `${facts.join('\n')}\n\n${(l.description ?? '').slice(0, 4000)}`);
  }

  private profileText(p: Partial<JobProfile> | Record<string, unknown>) {
    const v = p as Record<string, unknown>;
    return tag('profile', [
      v.headline && `Headline: ${v.headline}`, v.experienceYears != null && `Years of experience: ${v.experienceYears}`,
      v.visaStatus && `Visa status: ${v.visaStatus}`, v.emirate && `Lives in: ${v.emirate}`, v.skills && `Skills: ${v.skills}`, v.summary && `Summary: ${v.summary}`,
    ].filter(Boolean).join('\n'));
  }

  private async myProfile(userId: number) {
    const p = await this.profiles.findOne({ where: { userId } });
    if (!p) throw new BadRequestException('Create your job profile first.');
    return p;
  }

  private async myCv(userId: number) {
    const p = await this.profiles.findOne({ where: { userId }, select: ['userId', 'cvId'] });
    const cv = p?.cvId ? await this.cvs.createQueryBuilder('c').addSelect('c.data').where('c.id = :id AND c.userId = :userId', { id: p.cvId, userId }).getOne() : null;
    if (!cv?.data) throw new BadRequestException('Upload your CV (PDF) to your job profile first.');
    return { type: 'document' as const, source: { type: 'base64' as const, media_type: 'application/pdf' as const, data: Buffer.from(cv.data).toString('base64') } };
  }

  // Employer: notes → full job ad in English and Arabic.
  async writeAd(userId: number, body: { title?: unknown; notes?: unknown; emirate?: unknown; jobType?: unknown }) {
    const title = tidy(body?.title, 80);
    const notes = tidy(body?.notes, 1500);
    if (!title && notes.length < 10) throw new BadRequestException('Enter the job title and a few words about the job.');
    const extra = [body?.emirate && `Emirate: ${tidy(body.emirate, 30)}`, body?.jobType && `Job type: ${tidy(body.jobType, 30)}`].filter(Boolean).join('\n');
    return this.ask(userId, 'job_write_ad', WRITE_AD_SYSTEM, [{ type: 'text', text: `${tag('notes', `Job title: ${title}\n${extra}\n${notes}`)}\nWrite the job ad as JSON.` }], 1800, parseWrittenAd);
  }

  // Job seeker: their own CV → suggested profile fields (they review before saving).
  async readCv(userId: number) {
    const doc = await this.myCv(userId);
    return this.ask(userId, 'job_read_cv', READ_CV_SYSTEM, [doc, { type: 'text', text: 'Fill the profile from this CV as JSON.' }], 900, parseCvProfile);
  }

  async reviewCv(userId: number) {
    const doc = await this.myCv(userId);
    return this.ask(userId, 'job_cv_review', CV_REVIEW_SYSTEM, [doc, { type: 'text', text: 'Review this CV as JSON.' }], 1000, parseCvReview);
  }

  async match(userId: number, listingId: number) {
    const [l, p] = await Promise.all([this.job(listingId), this.myProfile(userId)]);
    return this.ask(userId, 'job_match', MATCH_SYSTEM, [{ type: 'text', text: `${this.adText(l)}\n${this.profileText(p)}\nCompare as JSON.` }], 600, parseMatch);
  }

  async coverNote(userId: number, listingId: number) {
    const [l, p] = await Promise.all([this.job(listingId), this.myProfile(userId)]);
    return this.ask(userId, 'job_cover', COVER_SYSTEM, [{ type: 'text', text: `${this.adText(l)}\n${this.profileText(p)}\nWrite the note as JSON.` }], 600, parseCover);
  }

  async interviewPrep(userId: number, listingId: number) {
    const [l, p] = await Promise.all([this.job(listingId), this.profiles.findOne({ where: { userId } })]);
    return this.ask(userId, 'job_prep', PREP_SYSTEM, [{ type: 'text', text: `${this.adText(l)}\n${p ? this.profileText(p) : ''}\nPrepare as JSON.` }], 1200, parsePrep);
  }

  // Anyone signed in: short summary of a job ad, in English or Arabic. Cached per ad version.
  async summary(userId: number, listingId: number, langInput: unknown) {
    const lang = langInput === 'ar' ? 'ar' : 'en';
    const l = await this.job(listingId);
    if (l.status !== 'active') throw new BadRequestException('This job is no longer open.');
    const key = `${l.id}:${lang}:${new Date(l.updatedAt).getTime()}`;
    const hit = this.summaries.get(key);
    if (hit) return hit;
    const out = await this.ask(userId, 'job_summary', SUMMARY_SYSTEM(lang), [{ type: 'text', text: `${this.adText(l)}\nSummarise as JSON.` }], 800, parseSummary);
    if (this.summaries.size > 500) this.summaries.delete(this.summaries.keys().next().value!);
    this.summaries.set(key, out);
    return out;
  }

  // Employer: suggested order for applicants to one of their job ads. Saved on each application.
  async rank(employerId: number, listingId: number) {
    const l = await this.job(listingId);
    if (Number(l.userId) !== employerId) throw new ForbiddenException('Only the employer can rank applicants.');
    const apps = await this.applications.find({ where: { listingId, employerId, status: In(['submitted', 'viewed', 'shortlisted', 'interview', 'offer']) }, order: { createdAt: 'ASC' }, take: 40 });
    if (!apps.length) throw new BadRequestException('No applicants to rank yet.');
    const ids = apps.map((a) => Number(a.id));
    const people = apps.map((a) => {
      const answers = (a.answers ?? []).map((x) => `Q: ${x.q} A: ${x.a}`).join('\n');
      const { fullName: _name, ...profile } = (a.profile ?? {}) as Record<string, unknown>;
      return `Applicant id ${a.id}\n${this.profileText(profile)}${answers ? `\n${tag('notes', answers)}` : ''}${a.coverNote ? `\n${tag('notes', String(a.coverNote).slice(0, 600))}` : ''}`;
    });
    const ranked = await this.ask(employerId, 'job_rank', RANK_SYSTEM, [{ type: 'text', text: `${this.adText(l)}\n\n${people.join('\n\n')}\n\nRank as JSON.` }], 1800, (t) => parseRanking(t, ids));
    for (const r of ranked) await this.applications.update(r.id, { aiScore: r.score, aiReason: r.reason || null });
    return ranked;
  }
}
