import { cleanName, isPlaceholderEmail, passwordProblem } from './password-policy';
import { passwordVersion, sessionPayload } from './session';

describe('passwordProblem', () => {
  it('accepts ordinary good passwords', () => {
    for (const ok of ['blue camel sunset', 'Xk29!pqLm', 'correct-horse-9']) expect(passwordProblem(ok)).toBeNull();
  });
  it('refuses short, long, common and repeated passwords', () => {
    expect(passwordProblem('abc')).toMatch(/at least 8/);
    expect(passwordProblem('a'.repeat(129))).toMatch(/at most 128/);
    expect(passwordProblem('Password123')).toMatch(/too easy/);
    expect(passwordProblem('zzzzzzzzzz')).toMatch(/too easy/);
    expect(passwordProblem(undefined)).toMatch(/at least 8/);
  });
  it('refuses the person\'s own email, phone or name', () => {
    expect(passwordProblem('mariam.ali!', { email: 'mariam.ali@x.com' })).toMatch(/email/);
    expect(passwordProblem('050 123 4567', { phone: '+971501234567' })).toMatch(/mobile/);
    expect(passwordProblem('Mariam Ali', { name: 'Mariam Ali' })).toMatch(/name/);
  });
});

describe('cleanName', () => {
  it('trims, collapses spaces and strips control characters', () => {
    expect(cleanName('  Mariam ‏  Ali\u0007 ')).toEqual({ name: 'Mariam Ali' });
    expect(cleanName('مريم علي')).toEqual({ name: 'مريم علي' });
  });
  it('refuses empty, 1-letter, digits-only, links and emails', () => {
    for (const bad of ['', ' ', 'A', '12345', 'buy at www.cheap.com', 'me@x.com', 'x'.repeat(101)]) {
      expect('problem' in cleanName(bad)).toBe(true);
    }
  });
});

describe('sessions', () => {
  it('fingerprint changes with the password hash and hides it', () => {
    const a = passwordVersion('$2b$10$aaaa');
    expect(a).toHaveLength(12);
    expect(a).not.toEqual(passwordVersion('$2b$10$bbbb'));
    expect(sessionPayload({ id: 1, email: 'e', phone: null, role: 'buyer', passwordHash: '$2b$10$aaaa' }).pv).toBe(a);
  });
  it('treats phone-code placeholder addresses as no email', () => {
    expect(isPlaceholderEmail('971501234567@suqly.local')).toBe(true);
    expect(isPlaceholderEmail('a@b.com')).toBe(false);
  });
});
