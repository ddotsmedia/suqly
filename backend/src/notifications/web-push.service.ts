import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as webpush from 'web-push';
import { PushSubscription } from './push-subscription.entity';

// Browser push notifications (Web Push with VAPID keys). Off until VAPID_PUBLIC_KEY,
// VAPID_PRIVATE_KEY and VAPID_SUBJECT are set on the server; everything is a no-op until then.
// A browser subscription is stored in push_subscriptions.fcmToken as "endpoint p256dh auth".

export interface BrowserSubscription {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

const MAX_STORED = 500; // push_subscriptions.fcmToken is varchar(500)

export function packSubscription(sub: unknown): string | null {
  const s = sub as BrowserSubscription;
  if (!s || typeof s.endpoint !== 'string' || !s.keys || typeof s.keys.p256dh !== 'string' || typeof s.keys.auth !== 'string') return null;
  let url: URL;
  try {
    url = new URL(s.endpoint);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  const b64 = /^[A-Za-z0-9_-]+=*$/;
  if (!b64.test(s.keys.p256dh) || !b64.test(s.keys.auth)) return null;
  const packed = `${s.endpoint} ${s.keys.p256dh} ${s.keys.auth}`;
  return packed.length <= MAX_STORED ? packed : null;
}

export function unpackSubscription(packed: string): BrowserSubscription | null {
  const [endpoint, p256dh, auth] = packed.split(' ');
  return endpoint?.startsWith('https://') && p256dh && auth ? { endpoint, keys: { p256dh, auth } } : null;
}

@Injectable()
export class WebPushService {
  private readonly logger = new Logger(WebPushService.name);
  readonly publicKey = process.env.VAPID_PUBLIC_KEY || '';
  readonly enabled: boolean;

  constructor(@InjectRepository(PushSubscription) private subs: Repository<PushSubscription>) {
    const priv = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT || 'mailto:support@suqly.com';
    this.enabled = Boolean(this.publicKey && priv);
    if (this.enabled) {
      try {
        webpush.setVapidDetails(subject, this.publicKey, priv!);
      } catch (e) {
        this.logger.error(`Invalid VAPID settings, push disabled: ${(e as Error).message}`);
        this.enabled = false;
      }
    }
  }

  async subscribe(userId: number, sub: unknown): Promise<boolean> {
    const packed = packSubscription(sub);
    if (!packed) return false;
    const existing = await this.subs.findOne({ where: { userId, fcmToken: packed } });
    if (existing) {
      if (!existing.active) await this.subs.update({ id: existing.id }, { active: true });
      return true;
    }
    await this.subs.save(this.subs.create({ userId, fcmToken: packed, topics: ['messages'], active: true }));
    return true;
  }

  async unsubscribe(userId: number, sub: unknown): Promise<void> {
    const packed = packSubscription(sub);
    if (packed) await this.subs.update({ userId, fcmToken: packed }, { active: false });
  }

  // Fire-and-forget: never let a push failure break the action that triggered it.
  async sendToUser(userId: number, payload: { title: string; body: string; url?: string }): Promise<number> {
    if (!this.enabled) return 0;
    const rows = await this.subs.find({ where: { userId, active: true } });
    let sent = 0;
    for (const row of rows) {
      const sub = unpackSubscription(row.fcmToken);
      if (!sub) continue;
      try {
        await webpush.sendNotification(sub, JSON.stringify(payload), { TTL: 60 * 60 * 24 });
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        // 404/410: the browser dropped the subscription; stop sending to it.
        if (code === 404 || code === 410) await this.subs.update({ id: row.id }, { active: false });
        else this.logger.warn(`Push to user ${userId} failed (${code ?? 'error'})`);
      }
    }
    return sent;
  }
}
