import { DEV_JWT_SECRET, jwtSecretProblem } from './session';

describe('jwtSecretProblem', () => {
  it('flags a missing, dev or short secret', () => {
    expect(jwtSecretProblem(undefined)).toMatch(/not set/);
    expect(jwtSecretProblem(DEV_JWT_SECRET)).toMatch(/dev secret/);
    expect(jwtSecretProblem('short-secret')).toMatch(/32/);
  });
  it('accepts a long random secret', () => {
    expect(jwtSecretProblem('k'.repeat(16) + 'Z9x!'.repeat(5))).toBeNull();
  });
});
