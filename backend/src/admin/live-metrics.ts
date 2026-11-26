import * as crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { trafficBuffer } from '../analytics/traffic-buffer';

/*
 * In-memory counters for the admin Live page: API traffic, page views, visitors and chat
 * connections. Nothing is written to the database. Visitors are counted by a salted hash
 * of IP + browser that is never stored or returned, and the salt changes every day, so no
 * identifier outlives the process or the day. Counts reset when the API restarts; daily
 * totals are also kept in the traffic_* tables (see analytics/traffic.service.ts).
 */

const MINUTE = 60_000;
const KEEP_MINUTES = 120;
const VISITOR_WINDOW = 5 * MINUTE;
const PAGE_WINDOW = 30 * MINUTE;
const MAX_PAGE_EVENTS = 20_000;
const MAX_VISITORS = 50_000;

type Bucket = { requests: number; errors: number; latencyMs: number; pageViews: number };

// Requests the panel makes itself, and plumbing, would drown out real traffic.
const IGNORED = /^\/(api\/)?(admin|live|health|socket\.io|uploads|api\/docs)(\/|$)/;

const PRIVATE_IP = /^(::ffff:)?(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|^::1$/;

export function normalizePath(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let path = raw.trim().split(/[?#]/)[0];
  if (!path.startsWith('/') || path.startsWith('//') || path.length > 200) return null;
  if (/^\/admin(\/|$)/.test(path)) return null;
  // Group ids so "/listings/123" and "/listings/456" count as one page type.
  path = path.replace(/\/\d+(?=\/|$)/g, '/:id');
  return path.length > 1 ? path.replace(/\/+$/, '') : '/';
}

export class LiveMetrics {
  private buckets = new Map<number, Bucket>();
  private visitors = new Map<string, number>();
  private pages: { path: string; at: number }[] = [];
  private sockets = new Map<number, number>();
  private salt = crypto.randomBytes(16).toString('hex');
  private saltDay = '';
  readonly startedAt: number;

  constructor(private now: () => number = Date.now) {
    this.startedAt = now();
  }

  private bucket(at: number): Bucket {
    const key = Math.floor(at / MINUTE);
    let b = this.buckets.get(key);
    if (!b) {
      b = { requests: 0, errors: 0, latencyMs: 0, pageViews: 0 };
      this.buckets.set(key, b);
      for (const k of this.buckets.keys()) if (k < key - KEEP_MINUTES) this.buckets.delete(k);
    }
    return b;
  }

  private visitorKey(ip: string, agent: string, at: number): string {
    const day = new Date(at).toISOString().slice(0, 10);
    if (day !== this.saltDay) {
      this.saltDay = day;
      this.salt = crypto.randomBytes(16).toString('hex');
      this.visitors.clear();
    }
    return crypto.createHash('sha256').update(`${this.salt}|${ip}|${agent}`).digest('base64url').slice(0, 22);
  }

  private seeVisitor(ip: string | undefined, agent: string | undefined, at: number) {
    // Server-side rendering calls the API from inside the Docker network; that is not a visitor.
    if (!ip || PRIVATE_IP.test(ip)) return;
    const key = this.visitorKey(ip, agent ?? '', at);
    this.visitors.set(key, at);
    trafficBuffer.visitor(key);
    if (this.visitors.size > MAX_VISITORS) {
      for (const [k, seen] of this.visitors) if (seen < at - VISITOR_WINDOW) this.visitors.delete(k);
    }
  }

  recordRequest(path: string, status: number, ms: number, ip?: string, agent?: string) {
    if (IGNORED.test(path)) return;
    const at = this.now();
    const b = this.bucket(at);
    b.requests++;
    b.latencyMs += ms;
    if (status >= 500) b.errors++;
    trafficBuffer.request(status);
    this.seeVisitor(ip, agent, at);
  }

  recordPageView(rawPath: unknown, ip?: string, agent?: string): boolean {
    const path = normalizePath(rawPath);
    if (!path) return false;
    const at = this.now();
    this.bucket(at).pageViews++;
    trafficBuffer.pageView(path);
    this.pages.push({ path, at });
    if (this.pages.length > MAX_PAGE_EVENTS) this.pages.splice(0, this.pages.length - MAX_PAGE_EVENTS);
    this.seeVisitor(ip, agent, at);
    return true;
  }

  socketConnected(userId: number) {
    this.sockets.set(userId, (this.sockets.get(userId) ?? 0) + 1);
  }

  socketDisconnected(userId: number) {
    const n = (this.sockets.get(userId) ?? 0) - 1;
    if (n > 0) this.sockets.set(userId, n);
    else this.sockets.delete(userId);
  }

  snapshot(minutes = 60) {
    const at = this.now();
    const current = Math.floor(at / MINUTE);
    const series: { minute: string; requests: number; errors: number; pageViews: number; avgMs: number }[] = [];
    for (let k = current - minutes + 1; k <= current; k++) {
      const b = this.buckets.get(k);
      series.push({
        minute: new Date(k * MINUTE).toISOString(),
        requests: b?.requests ?? 0,
        errors: b?.errors ?? 0,
        pageViews: b?.pageViews ?? 0,
        avgMs: b?.requests ? Math.round(b.latencyMs / b.requests) : 0,
      });
    }
    let visitorsNow = 0;
    for (const seen of this.visitors.values()) if (seen >= at - VISITOR_WINDOW) visitorsNow++;

    this.pages = this.pages.filter((p) => p.at >= at - PAGE_WINDOW);
    const counts = new Map<string, number>();
    for (const p of this.pages) counts.set(p.path, (counts.get(p.path) ?? 0) + 1);
    const topPages = [...counts.entries()].map(([path, views]) => ({ path, views })).sort((a, b) => b.views - a.views).slice(0, 10);

    const last5 = series.slice(-5);
    const sum = (k: 'requests' | 'errors' | 'pageViews') => last5.reduce((n, s) => n + s[k], 0);
    const req5 = sum('requests');
    return {
      startedAt: new Date(this.startedAt).toISOString(),
      visitorsNow,
      chatOnline: this.sockets.size,
      requestsPerMin: Math.round((req5 / 5) * 10) / 10,
      pageViewsPerMin: Math.round((sum('pageViews') / 5) * 10) / 10,
      errorRate: req5 ? Math.round((sum('errors') / req5) * 1000) / 10 : 0,
      avgMs: req5 ? Math.round(last5.reduce((n, s) => n + s.avgMs * s.requests, 0) / req5) : 0,
      pageViews30m: this.pages.length,
      topPages,
      series,
    };
  }
}

// One per API process (production runs a single backend container).
export const liveMetrics = new LiveMetrics();

export function liveMetricsMiddleware(req: Request, res: Response, next: NextFunction) {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    liveMetrics.recordRequest(req.path, res.statusCode, ms, req.ip, req.get('user-agent'));
  });
  next();
}
