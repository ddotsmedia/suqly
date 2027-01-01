import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { TrackLink, TrackSignup } from './growth.entities';

const CODE = /^[a-z0-9-]{2,30}$/;
// Only accounts this new are credited to a link.
export const NEW_ACCOUNT_HOURS = 48;

export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24).replace(/-+$/, '');

// A path on this site only; anything else (another host, "//evil") becomes the home page.
export const safePath = (p: unknown): string =>
  typeof p === 'string' && /^\/(?![/\\])[A-Za-z0-9\-._~/?=&%]{0,199}$/.test(p) ? p : '/';

@Injectable()
export class TrackLinksService {
  constructor(
    @InjectRepository(TrackLink) private links: Repository<TrackLink>,
    @InjectRepository(TrackSignup) private signups: Repository<TrackSignup>,
    @InjectRepository(User) private users: Repository<User>,
  ) {}

  async create(body: { name?: unknown; path?: unknown }) {
    const name = typeof body?.name === 'string' ? body.name.replace(/\s+/g, ' ').trim().slice(0, 80) : '';
    if (name.length < 2) throw new BadRequestException('Give the link a name, e.g. the WhatsApp group name');
    // Arabic or emoji-only names have no latin slug, so fall back to "g".
    const base = slugify(name) || 'g';
    let code = base.length >= 2 ? base : `${base}-1`;
    for (let i = 2; await this.links.findOne({ where: { code } }); i++) code = `${base}-${i}`;
    return this.links.save(this.links.create({ name, code, path: safePath(body?.path) }));
  }

  // Public: where a link goes. `count` is false for repeat opens from the same browser.
  async open(code: string, count: boolean) {
    const link = CODE.test(code) ? await this.links.findOne({ where: { code } }) : null;
    if (!link) return { path: '/' };
    if (count) await this.links.increment({ id: link.id }, 'visits', 1);
    return { path: link.path };
  }

  // Called after sign-in with the code the browser remembered.
  async claim(userId: number, code: unknown) {
    if (typeof code !== 'string' || !CODE.test(code)) return { claimed: false };
    const [link, me, existing] = await Promise.all([
      this.links.findOne({ where: { code } }),
      this.users.findOne({ where: { id: userId }, select: ['id', 'createdAt'] }),
      this.signups.findOne({ where: { userId } }),
    ]);
    if (!link || !me || existing) return { claimed: false };
    if (Date.now() - new Date(me.createdAt).getTime() > NEW_ACCOUNT_HOURS * 3600_000) return { claimed: false };
    await this.signups.save(this.signups.create({ userId, linkId: link.id }));
    return { claimed: true };
  }

  async list() {
    const rows: any[] = await this.links.query(
      `SELECT t.id, t.code, t.name, t.path, t.visits, t."createdAt",
              count(DISTINCT s."userId")::int AS signups,
              count(l.id)::int AS ads
         FROM track_links t
         LEFT JOIN track_signups s ON s."linkId" = t.id
         LEFT JOIN listings l ON l."userId" = s."userId" AND l."publishedAt" IS NOT NULL
        GROUP BY t.id ORDER BY t.visits DESC, t.id DESC LIMIT 500`,
    );
    return rows;
  }

  async remove(id: number) {
    const link = await this.links.findOne({ where: { id } });
    if (!link) throw new NotFoundException('Link not found');
    await this.signups.delete({ linkId: id });
    await this.links.delete({ id });
    return { removed: true };
  }
}
