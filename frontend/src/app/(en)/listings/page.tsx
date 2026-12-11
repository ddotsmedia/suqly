import { fetchListingsFiltered } from '@/lib/site';
import ListingsStaticGrid from '@/components/ListingsStaticGrid';
import ListingsClient from './ListingsClient';

export const revalidate = 300;

// Server component: the newest listings are in the HTML, so the page is not client-only.
export default async function ListingsPage() {
  const initial = await fetchListingsFiltered({}, 24);
  return <ListingsClient fallback={<ListingsStaticGrid items={initial} />} />;
}
