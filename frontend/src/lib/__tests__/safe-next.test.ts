import { safeNextPath } from '@/lib/safe-next';

describe('safeNextPath', () => {
  it.each([
    ['/messages/7?listing=12', '/messages/7?listing=12'],
    ['/listings/5#photos', '/listings/5#photos'],
    ['/wishlist', '/wishlist'],
  ])('keeps same-site path %s', (input, expected) => {
    expect(safeNextPath(input)).toBe(expected);
  });

  it.each([
    'https://evil.example/login',
    '//evil.example',
    '/\\evil.example',
    'javascript:alert(1)',
    'messages/7',
    '/\tevil',
    '',
    null,
    undefined,
  ])('falls back to the dashboard for %p', (input) => {
    expect(safeNextPath(input as any)).toBe('/seller/dashboard');
  });
});
