import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

// Ready-to-paste WhatsApp messages listing new ads, for Suqly's community groups.
const CATEGORY_NOUN: Record<string, [string, string]> = {
  jobs: ['job', 'jobs'],
  motors: ['car', 'cars'],
  property: ['property ad', 'property ads'],
  goods: ['item for sale', 'items for sale'],
  services: ['service', 'services'],
  businesses: ['business for sale', 'businesses for sale'],
};
const CATEGORY_EMOJI: Record<string, string> = { jobs: '💼', motors: '🚗', property: '🏠', goods: '🛍️', services: '🛠️', businesses: '🏪' };
const EMIRATE_NAME: Record<string, string> = {
  dubai: 'Dubai', abudhabi: 'Abu Dhabi', sharjah: 'Sharjah', ajman: 'Ajman', umm_al_quwain: 'Umm Al Quwain',
  ras_al_khaimah: 'Ras Al Khaimah', fujairah: 'Fujairah', al_ain: 'Al Ain',
};
export const DIGEST_PERIODS: Record<string, { hours: number; label: string }> = {
  '24h': { hours: 24, label: 'today' },
  '3d': { hours: 72, label: 'in the last 3 days' },
  '7d': { hours: 168, label: 'this week' },
};

export type DigestItem = { id: number; title: string; price: number; category: string; emirate: string; attributes: Record<string, unknown> | null; createdAt: string; link: string };

const siteBase = () => (process.env.FRONTEND_URL || 'https://suqly.com').replace(/\/+$/, '');
// WhatsApp formats *bold* and _italic_; strip those marks and line breaks from seller text.
const clean = (s: string, max: number) => {
  const t = s.replace(/[*_~`]/g, '').replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
};

export function priceText(item: Pick<DigestItem, 'price' | 'category' | 'attributes'>): string {
  const p = Number(item.price);
  if (!(p > 0)) return item.category === 'jobs' ? 'Salary on request' : '';
  const a = item.attributes ?? {};
  if (item.category === 'jobs') {
    const max = Number(a.salaryMax);
    return max > p ? `AED ${p.toLocaleString('en-US')}–${max.toLocaleString('en-US')}/month` : `AED ${p.toLocaleString('en-US')}/month`;
  }
  return `AED ${p.toLocaleString('en-US')}${item.category === 'property' && a.purpose === 'rent' ? '/year' : ''}`;
}

export function digestText(items: DigestItem[], o: { category?: string; emirate?: string; period: string }): string {
  const [one, many] = (o.category && CATEGORY_NOUN[o.category]) || ['new ad', 'new ads'];
  const where = o.emirate && EMIRATE_NAME[o.emirate] ? ` in ${EMIRATE_NAME[o.emirate]}` : ' in the UAE';
  const when = DIGEST_PERIODS[o.period]?.label ?? 'today';
  const emoji = (o.category && CATEGORY_EMOJI[o.category]) || '🆕';
  const head = `${emoji} *${items.length} new ${items.length === 1 ? one : many}${where} ${when}* on Suqly`;
  const lines = items.map((it, i) => {
    const extra = [priceText(it), o.emirate ? '' : EMIRATE_NAME[it.emirate] ?? ''].filter(Boolean).join(' · ');
    return `${i + 1}. ${clean(it.title, 70)}${extra ? `\n   ${extra}` : ''}\n   ${it.link}`;
  });
  const browse = o.category === 'jobs' ? `${siteBase()}/jobs${o.emirate ? `?emirate=${o.emirate}` : ''}` : `${siteBase()}/listings?${new URLSearchParams({ ...(o.category ? { category: o.category } : {}), ...(o.emirate ? { emirate: o.emirate } : {}) })}`;
  return [head, '', ...lines, '', `See more: ${browse}`, 'Post your ad free: ' + `${siteBase()}/sell`, '', o.category === 'jobs' ? '⚠️ Never pay for a job, visa or training. Suqly never asks for money by WhatsApp.' : '⚠️ Never pay before you see the item. Suqly never asks for money by WhatsApp.'].join('\n');
}

@Injectable()
export class AdminDigestService {
  constructor(@InjectDataSource() private readonly db: DataSource) {}

  async build(q: { category?: string; emirate?: string; period?: string; limit?: unknown; photosOnly?: unknown }) {
    const category = q.category && CATEGORY_NOUN[q.category] ? q.category : undefined;
    const emirate = q.emirate && EMIRATE_NAME[q.emirate] ? q.emirate : undefined;
    const period = q.period && DIGEST_PERIODS[q.period] ? q.period : '24h';
    const limit = Math.min(20, Math.max(3, Number(q.limit) || 10));
    const params: unknown[] = [new Date(Date.now() - DIGEST_PERIODS[period].hours * 3600_000)];
    let where = `l.status = 'active' AND l."createdAt" >= $1`;
    if (category) where += ` AND l.category = $${params.push(category)}`;
    if (emirate) where += ` AND l.emirate = $${params.push(emirate)}`;
    if (q.photosOnly === '1' || q.photosOnly === 'true') where += ` AND EXISTS (SELECT 1 FROM listing_images i WHERE i."listingId" = l.id)`;
    const [rows, count] = await Promise.all([
      this.db.query(
        `SELECT l.id, l.title, coalesce(l.price, 0) AS price, l.category, l.emirate, l.attributes, l."createdAt"
           FROM listings l WHERE ${where} ORDER BY l."createdAt" DESC LIMIT ${limit}`,
        params,
      ),
      this.db.query(`SELECT count(*) AS n FROM listings l WHERE ${where}`, params),
    ]);
    // Short /l/<id> links tagged so the visits show up as coming from WhatsApp.
    const items: DigestItem[] = rows.map((r: Record<string, unknown>) => ({
      id: Number(r.id),
      title: String(r.title ?? ''),
      price: Number(r.price ?? 0),
      category: String(r.category ?? ''),
      emirate: String(r.emirate ?? ''),
      attributes: (r.attributes as Record<string, unknown>) ?? null,
      createdAt: String(r.createdAt),
      link: `${siteBase()}/l/${r.id}`,
    }));
    return { items, total: Number(count[0]?.n ?? 0), text: items.length ? digestText(items, { category, emirate, period }) : '', category: category ?? null, emirate: emirate ?? null, period, limit };
  }
}
