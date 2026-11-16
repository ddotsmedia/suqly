import { passwordProblem } from '@/lib/account';

describe('passwordProblem', () => {
  it('accepts a valid first password', () => {
    expect(passwordProblem('long-enough', 'long-enough')).toBeNull();
  });
  it('requires the current password when changing', () => {
    expect(passwordProblem('long-enough', 'long-enough', '')).toMatch(/current password/);
    expect(passwordProblem('long-enough', 'long-enough', 'old-one-1')).toBeNull();
  });
  it('checks length, match and reuse', () => {
    expect(passwordProblem('short', 'short')).toMatch(/at least 8/);
    expect(passwordProblem('x'.repeat(129), 'x'.repeat(129))).toMatch(/at most 128/);
    expect(passwordProblem('long-enough', 'long-enougH')).toMatch(/do not match/);
    expect(passwordProblem('same-pass-1', 'same-pass-1', 'same-pass-1')).toMatch(/different/);
  });
});
