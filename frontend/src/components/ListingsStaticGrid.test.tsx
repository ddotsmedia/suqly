/** @jest-environment node */
import { renderToStaticMarkup } from 'react-dom/server';
import ListingsStaticGrid from '@/components/ListingsStaticGrid';

describe('ListingsStaticGrid', () => {
  it('puts listing titles, prices and links in the server HTML', () => {
    const html = renderToStaticMarkup(
      <ListingsStaticGrid items={[{ id: 7, title: 'Toyota Corolla 2019', price: 52000, currency: 'AED', emirate: 'dubai' }]} />,
    );
    expect(html).toContain('Toyota Corolla 2019');
    expect(html).toContain('AED 52,000');
    expect(html).toContain('href="/listings/7"');
  });

  it('renders nothing when there are no listings', () => {
    expect(renderToStaticMarkup(<ListingsStaticGrid items={[]} />)).toBe('');
  });
});
