import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHmac, timingSafeEqual } from 'crypto';
import { Repository } from 'typeorm';
import { AiDraftService } from '../ai/ai-draft.service';
import { normalizePhone } from '../auth/phone';
import { ImageUploadService } from '../listings/image-upload.service';
import { ListingsService } from '../listings/listings.service';
import { PhotoCheckService } from '../listings/photo-check.service';
import { isDeletedUser, isSuspended } from '../users/account.service';
import { User } from '../users/user.entity';
import { parseAdText } from './whatsapp-text';

const MAX_PHOTOS = 5;
const MAX_MEDIA_BYTES = 10 * 1024 * 1024;
const DRAFTS_PER_DAY = 10;
const MAX_PENDING = 500;

type Pending = { texts: string[]; media: string[]; timer?: NodeJS.Timeout };

// "Post an ad by WhatsApp". Off until the four WHATSAPP_* keys are set. A seller sends photos and a
// line of text; once they stop for a moment we make a private draft that they check and publish.
@Injectable()
export class WhatsAppService implements OnModuleDestroy {
  private readonly log = new Logger(WhatsAppService.name);
  private pending = new Map<string, Pending>();
  private seen = new Set<string>();
  private drafts = new Map<string, number[]>();

  constructor(
    @InjectRepository(User) private users: Repository<User>,
    private listings: ListingsService,
    private images: ImageUploadService,
    private photoCheck: PhotoCheckService,
    private ai: AiDraftService,
  ) {}

  private get config() {
    const env = process.env;
    return {
      token: env.WHATSAPP_TOKEN || '',
      phoneId: env.WHATSAPP_PHONE_ID || '',
      appSecret: env.WHATSAPP_APP_SECRET || '',
      verifyToken: env.WHATSAPP_VERIFY_TOKEN || '',
      version: env.WHATSAPP_API_VERSION || 'v27.0',
      quietMs: Number(env.WHATSAPP_QUIET_MS) || 45_000,
      site: (env.FRONTEND_URL || 'https://suqly.com').replace(/\/$/, ''),
    };
  }

  get enabled() {
    const c = this.config;
    return !!(c.token && c.phoneId && c.appSecret && c.verifyToken);
  }

  onModuleDestroy() {
    for (const p of this.pending.values()) clearTimeout(p.timer);
  }

  verify(mode: unknown, token: unknown): boolean {
    return this.enabled && mode === 'subscribe' && token === this.config.verifyToken;
  }

  // Meta signs the exact request bytes with the app secret.
  signatureOk(raw: Buffer | undefined, header: unknown): boolean {
    if (!this.enabled || !raw || typeof header !== 'string') return false;
    const expected = Buffer.from(`sha256=${createHmac('sha256', this.config.appSecret).update(raw).digest('hex')}`);
    const given = Buffer.from(header);
    return given.length === expected.length && timingSafeEqual(given, expected);
  }

  receive(body: any) {
    for (const entry of body?.entry ?? []) {
      for (const change of entry?.changes ?? []) {
        const value = change?.value;
        if (value?.metadata?.phone_number_id !== this.config.phoneId) continue;
        for (const message of value?.messages ?? []) this.queue(message);
      }
    }
  }

  private queue(message: any) {
    const from = String(message?.from ?? '');
    const id = String(message?.id ?? '');
    if (!/^\d{8,15}$/.test(from) || !id || this.seen.has(id)) return; // Meta retries deliveries
    this.seen.add(id);
    if (this.seen.size > 5000) this.seen.delete(this.seen.values().next().value!);
    if (!this.pending.has(from) && this.pending.size >= MAX_PENDING) return;

    const p = this.pending.get(from) ?? { texts: [], media: [] };
    if (message.type === 'text' && message.text?.body) p.texts.push(String(message.text.body).slice(0, 2000));
    if (message.type === 'image' && message.image?.id) {
      if (p.media.length < MAX_PHOTOS) p.media.push(String(message.image.id));
      if (message.image.caption) p.texts.push(String(message.image.caption).slice(0, 2000));
    }
    if (p.texts.length > 10) p.texts.length = 10;
    clearTimeout(p.timer);
    p.timer = setTimeout(() => {
      this.pending.delete(from);
      void this.process(from, p.texts.join('\n'), p.media).catch((e) => this.log.warn(`WhatsApp draft failed: ${(e as Error).message}`));
    }, this.config.quietMs);
    this.pending.set(from, p);
  }

  async process(from: string, text: string, media: string[]) {
    const site = this.config.site;
    const phone = normalizePhone(`+${from}`);
    // Only a verified number, so an ad cannot land in someone else's account.
    const user = phone ? await this.users.findOne({ where: { phone, phoneVerified: true } }) : null;
    if (!user || isDeletedUser(user) || isSuspended(user)) {
      return this.reply(from, `To post by WhatsApp, first sign in to Suqly with this mobile number: ${site}/auth\nThen send your photos and details again.`);
    }
    if (!media.length && text.trim().length < 5) {
      return this.reply(from, 'Send photos of the item with one line about it, for example: "Sofa 3 seater, AED 400, Sharjah".');
    }
    const day = Date.now() - 24 * 3600_000;
    const recent = (this.drafts.get(from) ?? []).filter((t) => t > day);
    if (recent.length >= DRAFTS_PER_DAY) return this.reply(from, `That is ${DRAFTS_PER_DAY} drafts today. Post the next one at ${site}/sell/new`);
    this.drafts.set(from, [...recent, Date.now()]);

    try {
      const files = await this.download(media);
      const typed = parseAdText(text);
      const ai = files.length ? await this.ai.draft(Number(user.id), files).catch(() => null) : null;
      let title = typed.title.length >= 5 ? typed.title : ai?.title ?? '';
      if (title.length < 5) title = 'Item for sale';

      const listing = await this.listings.create(Number(user.id), {
        title,
        description: typed.description.length > 40 ? typed.description : ai?.description || typed.description,
        category: ai?.category ?? 'goods',
        condition: ai?.condition ?? undefined,
        attributes: ai?.attributes ?? {},
        emirate: typed.emirate ?? 'dubai',
        price: typed.price ?? undefined,
      });

      let photos = 0;
      for (const file of files) {
        try {
          const urls = await this.images.saveImages(await this.images.validateAndCompressImage(file));
          await this.photoCheck.record(Number(user.id), urls.fullUrl, file.buffer);
          await this.listings.addImage(listing.id, Number(user.id), urls.fullUrl, urls.thumbnailUrl);
          photos++;
        } catch (e) {
          this.log.warn(`WhatsApp photo skipped: ${(e as Error).message}`);
        }
      }
      const check = [typed.price === null && 'price', !typed.emirate && 'emirate (set to Dubai)', 'category'].filter(Boolean).join(', ');
      return this.reply(
        from,
        `Your draft is ready with ${photos} photo${photos === 1 ? '' : 's'}: "${title}"\n1. Check the ${check}: ${site}/listings/${listing.id}/edit\n2. Publish it from My ads: ${site}/seller/dashboard\nNothing is public until you publish.`,
      );
    } catch (e) {
      // 4xx messages (trade licence needed, bad title…) are meant for the seller.
      const status = (e as any)?.getStatus?.();
      const why = status && status < 500 ? (e as Error).message : 'Something went wrong.';
      return this.reply(from, `Could not make your ad. ${why}\nYou can post it at ${site}/sell/new`);
    }
  }

  private async download(ids: string[]): Promise<Express.Multer.File[]> {
    const { token, version } = this.config;
    const headers = { Authorization: `Bearer ${token}` };
    const files: Express.Multer.File[] = [];
    for (const id of ids) {
      if (!/^\d{1,40}$/.test(id)) continue;
      try {
        const meta: any = await (await fetch(`https://graph.facebook.com/${version}/${id}`, { headers, signal: AbortSignal.timeout(20_000) })).json();
        const host = new URL(meta.url).hostname;
        // The token is only ever sent to Meta's own hosts.
        if (!/(^|\.)(facebook\.com|fbsbx\.com|whatsapp\.net)$/.test(host) || Number(meta.file_size) > MAX_MEDIA_BYTES) continue;
        const res = await fetch(meta.url, { headers, signal: AbortSignal.timeout(30_000) });
        if (!res.ok) continue;
        const buffer = Buffer.from(await res.arrayBuffer());
        if (buffer.length > MAX_MEDIA_BYTES) continue;
        files.push({ buffer, size: buffer.length, mimetype: String(meta.mime_type), originalname: `whatsapp-${id}.jpg` } as Express.Multer.File);
      } catch (e) {
        this.log.warn(`WhatsApp photo download failed: ${(e as Error).message}`);
      }
    }
    return files;
  }

  private async reply(to: string, body: string) {
    const { token, phoneId, version } = this.config;
    const res = await fetch(`https://graph.facebook.com/${version}/${phoneId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body } }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) this.log.warn(`WhatsApp reply failed: ${res.status}`);
  }
}
