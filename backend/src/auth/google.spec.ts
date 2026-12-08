import * as crypto from 'crypto';
import { verifyGoogleIdToken } from './google';

// Signs test tokens with our own RSA key standing in for Google's.
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const other = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const CLIENT = 'test-client.apps.googleusercontent.com';
const NOW = 1_800_000_000_000;
const getKey = async (kid: string) => (kid === 'k1' ? publicKey : null);

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
export function signGoogleToken(claims: Record<string, unknown>, opts: { kid?: string; alg?: string; key?: crypto.KeyObject } = {}): string {
  const head = b64({ alg: opts.alg ?? 'RS256', kid: opts.kid ?? 'k1', typ: 'JWT' });
  const body = b64(claims);
  const sig = crypto.sign('RSA-SHA256', Buffer.from(`${head}.${body}`), opts.key ?? privateKey).toString('base64url');
  return `${head}.${body}.${sig}`;
}
const good = {
  iss: 'https://accounts.google.com', aud: CLIENT, sub: '1234567890', email: 'Seller@Gmail.com',
  email_verified: true, name: 'Sara Seller', iat: NOW / 1000 - 10, exp: NOW / 1000 + 3600,
};
const verify = (t: string) => verifyGoogleIdToken(t, { clientId: CLIENT, getKey, nowMs: NOW });

describe('verifyGoogleIdToken', () => {
  it('accepts a valid token and lower-cases the email', async () => {
    await expect(verify(signGoogleToken(good))).resolves.toEqual({ sub: '1234567890', email: 'seller@gmail.com', name: 'Sara Seller' });
  });

  it('refuses a token signed by another key, or a tampered one', async () => {
    expect(await verify(signGoogleToken(good, { key: other.privateKey }))).toBeNull();
    const [h, , s] = signGoogleToken(good).split('.');
    expect(await verify(`${h}.${b64({ ...good, email: 'attacker@gmail.com' })}.${s}`)).toBeNull();
  });

  it('refuses unknown key ids and non-RS256 tokens', async () => {
    expect(await verify(signGoogleToken(good, { kid: 'nope' }))).toBeNull();
    expect(await verify(signGoogleToken(good, { alg: 'none' }))).toBeNull();
  });

  it('refuses another app, another issuer, expired tokens and unverified emails', async () => {
    expect(await verify(signGoogleToken({ ...good, aud: 'someone-else' }))).toBeNull();
    expect(await verify(signGoogleToken({ ...good, iss: 'https://evil.test' }))).toBeNull();
    expect(await verify(signGoogleToken({ ...good, exp: NOW / 1000 - 3600 }))).toBeNull();
    expect(await verify(signGoogleToken({ ...good, email_verified: false }))).toBeNull();
    expect(await verify(signGoogleToken({ ...good, email: undefined }))).toBeNull();
  });

  it('refuses garbage and an empty client id', async () => {
    expect(await verify('not-a-jwt')).toBeNull();
    expect(await verifyGoogleIdToken(signGoogleToken(good), { clientId: '', getKey, nowMs: NOW })).toBeNull();
  });
});
