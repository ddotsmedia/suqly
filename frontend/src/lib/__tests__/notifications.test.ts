import { splitNotification } from '@/lib/notifications';

describe('splitNotification', () => {
  it('reads body and pulls out a trailing listing link', () => {
    expect(splitNotification({ body: 'Now AED 2,900, down from AED 3,200 (9% less). /listings/12' })).toEqual({
      text: 'Now AED 2,900, down from AED 3,200 (9% less).',
      href: '/listings/12',
    });
  });
  it('falls back to message and leaves plain text alone', () => {
    expect(splitNotification({ message: 'Your listing was approved.' })).toEqual({ text: 'Your listing was approved.', href: null });
    expect(splitNotification({})).toEqual({ text: '', href: null });
  });
  it('only links site paths at the end', () => {
    expect(splitNotification({ body: 'See /listings/5 for details' }).href).toBeNull();
    expect(splitNotification({ body: 'Go to https://evil.example/listings/5' }).href).toBeNull();
  });
});
