/** @jest-environment node */
import { renderToStaticMarkup } from 'react-dom/server';

jest.mock('next/font/google', () => ({
  IBM_Plex_Sans_Arabic: () => ({ className: 'plex-ar', variable: '--font-plex-arabic' }),
}));
jest.mock('@/components/Analytics', () => () => null);
jest.mock('@/components/PageViewBeacon', () => () => null);
jest.mock('@/components/ServiceWorkerRegister', () => () => null);

// eslint-disable-next-line @typescript-eslint/no-require-imports
const ArLayout = require('@/app/(ar)/layout').default;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const EnLayout = require('@/app/(en)/layout').default;

describe('root layouts', () => {
  it('Arabic root sets lang=ar and dir=rtl on <html> in the server HTML', () => {
    const html = renderToStaticMarkup(<ArLayout><main>مرحبا بك في سوقلي</main></ArLayout>);
    expect(html).toMatch(/^<html lang="ar" dir="rtl"/);
    expect(html).toContain('plex-ar');
    expect(html).toContain('مرحبا بك في سوقلي');
  });

  it('English root keeps lang=en and no dir', () => {
    const html = renderToStaticMarkup(<EnLayout><main>Hello</main></EnLayout>);
    expect(html).toMatch(/^<html lang="en"/);
    expect(html).not.toContain('dir="rtl"');
  });
});
