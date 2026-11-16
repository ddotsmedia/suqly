import { formatPhone, legacyPhoneDigits, normalizePhone } from './phone';

describe('normalizePhone', () => {
  it.each([
    ['+971 50 123 4567', '+971501234567'],
    ['+971501234567', '+971501234567'],
    ['00971 50 123 4567', '+971501234567'],
    ['971501234567', '+971501234567'],
    ['050 123 4567', '+971501234567'],
    ['050-123-4567', '+971501234567'],
    ['50 123 4567', '+971501234567'],
    ['+971 050 123 4567', '+971501234567'],
    ['04 123 4567', '+97141234567'],
    ['٠٥٠١٢٣٤٥٦٧', '+971501234567'],
    ['+44 7700 900123', '+447700900123'],
  ])('%s -> %s', (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });

  it.each(['', 'abc', '12345', '+971 50 12', '+9715012345678901', 'call me', undefined, 42])('rejects %p', (input) => {
    expect(normalizePhone(input as any)).toBeNull();
  });

  it('lists the digit forms an old row may hold', () => {
    expect(legacyPhoneDigits('+971501234567')).toEqual(['971501234567', '0501234567']);
    expect(legacyPhoneDigits('+447700900123')).toEqual(['447700900123']);
  });

  it('formats UAE mobiles for messages', () => {
    expect(formatPhone('+971501234567')).toBe('+971 50 123 4567');
    expect(formatPhone('+97141234567')).toBe('+97141234567');
  });
});
