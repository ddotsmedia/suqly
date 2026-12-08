import * as crypto from 'crypto';

// "Continue with Google": checks the ID token Google's sign-in button gives the browser.
// The token is a JWT signed by Google (RS256); we verify the signature against Google's
// published keys and check who issued it, who it is for, that it has not expired and that
// Google has verified the email. No extra dependency.

const CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const ISSUERS = ['accounts.google.com', 'https://accounts.google.com'];
const CLOCK_SKEW_S = 60;

export type GoogleProfile = { sub: string; email: string; name?: string };
export type KeyLookup = (kid: string) => Promise<crypto.KeyObject | null>;

// Public: the browser needs it to show the button. Empty means Google sign-in is off.
export const googleClientId = (): string => (process.env.GOOGLE_CLIENT_ID || '').trim();

let cache: { keys: Map<string, crypto.KeyObject>; until: number } | null = null;
let lastFetch = 0;

async function loadKeys(): Promise<Map<string, crypto.KeyObject>> {
  const res = await fetch(CERTS_URL, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`Google keys: HTTP ${res.status}`);
  const body = (await res.json()) as { keys?: Array<crypto.JsonWebKey & { kid?: string }> };
  const keys = new Map<string, crypto.KeyObject>();
  for (const jwk of body.keys ?? []) {
    if (jwk.kid) keys.set(jwk.kid, crypto.createPublicKey({ key: jwk, format: 'jwk' }));
  }
  const maxAge = Number(/max-age=(\d+)/.exec(res.headers.get('cache-control') || '')?.[1] || 3600);
  cache = { keys, until: Date.now() + Math.min(maxAge, 86400) * 1000 };
  return keys;
}

// Google rotates keys; an unknown key id triggers one refresh (at most once a minute).
export const googleKey: KeyLookup = async (kid) => {
  if (cache && cache.until > Date.now() && cache.keys.has(kid)) return cache.keys.get(kid)!;
  if (!cache || cache.until <= Date.now() || Date.now() - lastFetch > 60_000) {
    lastFetch = Date.now();
    return (await loadKeys()).get(kid) ?? null;
  }
  return cache.keys.get(kid) ?? null;
};

function part<T>(s: string): T {
  return JSON.parse(Buffer.from(s, 'base64url').toString('utf8')) as T;
}

/** The verified Google profile, or null if the token is not a valid sign-in for this app. */
export async function verifyGoogleIdToken(
  token: string,
  opts: { clientId: string; getKey?: KeyLookup; nowMs?: number },
): Promise<GoogleProfile | null> {
  try {
    const [h, p, s] = String(token ?? '').split('.');
    if (!h || !p || !s || !opts.clientId) return null;
    const header = part<{ alg?: string; kid?: string }>(h);
    if (header.alg !== 'RS256' || !header.kid) return null;
    const key = await (opts.getKey ?? googleKey)(header.kid);
    if (!key) return null;
    if (!crypto.verify('RSA-SHA256', Buffer.from(`${h}.${p}`), key, Buffer.from(s, 'base64url'))) return null;

    const c = part<{ iss?: string; aud?: string | string[]; exp?: number; iat?: number; sub?: string; email?: string; email_verified?: boolean | string; name?: string }>(p);
    const now = Math.floor((opts.nowMs ?? Date.now()) / 1000);
    const aud = Array.isArray(c.aud) ? c.aud : [c.aud];
    if (!ISSUERS.includes(String(c.iss)) || !aud.includes(opts.clientId)) return null;
    if (typeof c.exp !== 'number' || c.exp + CLOCK_SKEW_S < now) return null;
    if (typeof c.iat === 'number' && c.iat - CLOCK_SKEW_S > now) return null;
    if (typeof c.sub !== 'string' || !c.sub || c.sub.length > 64) return null;
    if (typeof c.email !== 'string' || !c.email.includes('@') || c.email.length > 100) return null;
    if (c.email_verified !== true && c.email_verified !== 'true') return null;
    return { sub: c.sub, email: c.email.trim().toLowerCase(), name: typeof c.name === 'string' ? c.name.trim().slice(0, 100) : undefined };
  } catch {
    return null;
  }
}
