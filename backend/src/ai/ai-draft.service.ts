import { BadRequestException, HttpException, HttpStatus, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import Anthropic from '@anthropic-ai/sdk';
import sharp from 'sharp';
import { MoreThanOrEqual, Repository } from 'typeorm';
import { AiUsage } from './ai-usage.entity';
import { AiDraft, costUsd, DRAFT_SYSTEM, parseDraft } from './ai-draft';

// Unset and empty values (compose passes "" for variables missing from .env) use the default.
const num = (v: string | undefined, fallback: number) => {
  if (v === undefined || v.trim() === '') return fallback;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

// "Sell with photos": the seller picks up to 3 photos and gets a suggested title, description,
// category and details to edit. Off unless ANTHROPIC_API_KEY is set; spending is capped per
// calendar month (AI_MONTHLY_CAP_USD, default 5) and per member per day (AI_DRAFTS_PER_DAY, default 10).
@Injectable()
export class AiDraftService {
  private readonly log = new Logger(AiDraftService.name);
  private client: Anthropic | null = null;

  constructor(@InjectRepository(AiUsage) private readonly usage: Repository<AiUsage>) {}

  get settings() {
    return {
      key: process.env.ANTHROPIC_API_KEY || '',
      model: process.env.AI_MODEL || 'claude-haiku-5-5',
      monthlyCapUsd: num(process.env.AI_MONTHLY_CAP_USD, 5),
      perDay: num(process.env.AI_DRAFTS_PER_DAY, 10),
      // USD per million tokens (Claude Haiku 5.5, prompts under 100K tokens).
      inPerM: num(process.env.AI_PRICE_INPUT_PER_MTOK, 0.1),
      outPerM: num(process.env.AI_PRICE_OUTPUT_PER_MTOK, 0.5),
    };
  }

  get enabled(): boolean {
    const s = this.settings;
    return !!s.key && s.monthlyCapUsd > 0;
  }

  private monthStart(now = new Date()) {
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  }

  async monthSpend(now = new Date()): Promise<{ usd: number; drafts: number }> {
    const r = await this.usage
      .createQueryBuilder('u')
      .select('coalesce(sum(u.costUsd), 0)', 'usd')
      .addSelect('count(*)', 'n')
      .where('u.createdAt >= :from', { from: this.monthStart(now) })
      .getRawOne();
    return { usd: Number(r?.usd ?? 0), drafts: Number(r?.n ?? 0) };
  }

  async draft(userId: number, files: Express.Multer.File[]): Promise<AiDraft> {
    if (!this.enabled) throw new ServiceUnavailableException('Filling an ad from photos is not available right now.');
    const photos = (files ?? []).filter((f) => /^image\/(jpeg|png|webp|heic|heif)$/i.test(f.mimetype)).slice(0, 3);
    if (!photos.length) throw new BadRequestException('Choose 1 to 3 photos.');

    const s = this.settings;
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const today = await this.usage.count({ where: { userId, createdAt: MoreThanOrEqual(since) } });
    if (today >= s.perDay) throw new HttpException(`You can fill ${s.perDay} ads from photos a day. Write this one yourself, or try again tomorrow.`, HttpStatus.TOO_MANY_REQUESTS);
    if ((await this.monthSpend()).usd >= s.monthlyCapUsd) {
      throw new ServiceUnavailableException('Filling ads from photos is paused for this month. Please write the ad yourself.');
    }

    // Small JPEGs: enough to recognise the item, and a fraction of the tokens of a phone photo.
    const images = await Promise.all(
      photos.map(async (f) => {
        try {
          return (await sharp(f.buffer).rotate().resize({ width: 1024, height: 1024, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 78 }).toBuffer()).toString('base64');
        } catch {
          throw new BadRequestException('One of the photos could not be read. Try a JPG or PNG.');
        }
      }),
    );

    this.client ??= new Anthropic({ apiKey: s.key });
    let res: Anthropic.Message;
    try {
      res = await this.client.messages.create({
        model: s.model,
        max_tokens: 700,
        system: DRAFT_SYSTEM,
        messages: [
          {
            role: 'user',
            content: [
              ...images.map((data) => ({ type: 'image' as const, source: { type: 'base64' as const, media_type: 'image/jpeg' as const, data } })),
              { type: 'text' as const, text: 'Write the ad draft as JSON.' },
            ],
          },
        ],
      });
    } catch (e) {
      this.log.warn(`AI draft failed: ${(e as Error).message}`);
      throw new ServiceUnavailableException('Could not read the photos right now. Please write the ad yourself or try again later.');
    }

    const inTok = res.usage?.input_tokens ?? 0;
    const outTok = res.usage?.output_tokens ?? 0;
    const text = res.content.map((b) => (b.type === 'text' ? b.text : '')).join('');
    const draft = parseDraft(text);
    await this.usage.save(
      this.usage.create({ userId, feature: 'sell_draft', model: s.model, inputTokens: inTok, outputTokens: outTok, costUsd: String(costUsd(inTok, outTok, s.inPerM, s.outPerM)), ok: !!draft }),
    );
    if (!draft) throw new ServiceUnavailableException('Could not work out what is in the photos. Please write the ad yourself.');
    return draft;
  }
}
