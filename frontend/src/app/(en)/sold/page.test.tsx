/** @jest-environment node */
import { renderToStaticMarkup } from 'react-dom/server';

jest.mock('./SoldClient', () => () => null);
// eslint-disable-next-line @typescript-eslint/no-require-imports
const SoldPage = require('./page').default;

describe('/sold server HTML', () => {
  it('includes the recent sold items before JavaScript runs', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: { count: 1, median: 900, low: 900, high: 900, items: [{ id: 3, title: 'Sofa set', price: 900, soldAt: new Date().toISOString(), emirate: 'dubai' }] },
      }),
    }) as unknown as typeof fetch;
    const el = await SoldPage();
    const html = renderToStaticMarkup(el.props.fallback);
    expect(html).toContain('Sofa set');
    expect(html).toContain('AED 900');
  });
});
