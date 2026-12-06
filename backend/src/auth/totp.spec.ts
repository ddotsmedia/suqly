import { base32Decode, base32Encode, hashRecoveryCode, matchTotp, newRecoveryCodes, newTotpSecret, openSecret, otpauthUrl, sealSecret, totpAt } from './totp';

describe('totp', () => {
  // RFC 6238 appendix B, SHA-1 seed "12345678901234567890" (last 6 of the 8-digit values).
  const seed = base32Encode(Buffer.from('12345678901234567890'));

  it('matches the RFC 6238 test vectors', () => {
    expect(seed).toBe('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
    expect(totpAt(seed, Math.floor(59 / 30))).toBe('287082');
    expect(totpAt(seed, Math.floor(1111111109 / 30))).toBe('081804');
    expect(totpAt(seed, Math.floor(1234567890 / 30))).toBe('005924');
    expect(totpAt(seed, Math.floor(2000000000 / 30))).toBe('279037');
  });

  it('round-trips base32', () => {
    const s = newTotpSecret();
    expect(s).toMatch(/^[A-Z2-7]{32}$/);
    expect(base32Encode(base32Decode(s))).toBe(s);
  });

  it('accepts one step of drift, refuses older drift, replays and bad input', () => {
    const now = 1111111109 * 1000;
    const step = Math.floor(1111111109 / 30);
    expect(matchTotp(seed, totpAt(seed, step), null, now)).toBe(step);
    expect(matchTotp(seed, totpAt(seed, step - 1), null, now)).toBe(step - 1);
    expect(matchTotp(seed, totpAt(seed, step + 1), null, now)).toBe(step + 1);
    expect(matchTotp(seed, totpAt(seed, step - 2), null, now)).toBeNull();
    expect(matchTotp(seed, totpAt(seed, step), step, now)).toBeNull(); // already used
    expect(matchTotp(seed, '12345', null, now)).toBeNull();
    expect(matchTotp(seed, 'abcdef', null, now)).toBeNull();
    expect(matchTotp(seed, ` ${totpAt(seed, step).slice(0, 3)} ${totpAt(seed, step).slice(3)} `, null, now)).toBe(step);
  });

  it('encrypts the stored secret and refuses tampering or another key', () => {
    process.env.JWT_SECRET = 'k1'.repeat(20);
    delete process.env.MFA_ENCRYPTION_KEY;
    const sealed = sealSecret(seed);
    expect(sealed).not.toContain(seed);
    expect(openSecret(sealed)).toBe(seed);
    expect(openSecret(sealed.slice(0, -2) + 'AA')).toBeNull();
    process.env.MFA_ENCRYPTION_KEY = 'another-key';
    expect(openSecret(sealed)).toBeNull();
    delete process.env.MFA_ENCRYPTION_KEY;
    expect(openSecret(null)).toBeNull();
  });

  it('makes 10 distinct recovery codes, hashed without spacing or case', () => {
    const codes = newRecoveryCodes();
    expect(codes).toHaveLength(10);
    expect(new Set(codes).size).toBe(10);
    expect(codes[0]).toMatch(/^[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}$/);
    expect(hashRecoveryCode(codes[0].toUpperCase().replace(/-/g, ' '))).toBe(hashRecoveryCode(codes[0]));
  });

  it('builds an authenticator link', () => {
    expect(otpauthUrl('admin@suqly.com', 'ABC')).toBe(
      'otpauth://totp/Suqly%20Admin%3Aadmin%40suqly.com?secret=ABC&issuer=Suqly%20Admin&algorithm=SHA1&digits=6&period=30',
    );
  });
});
