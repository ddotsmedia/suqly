import type { Metadata } from 'next';
import SellerProfileContent from './client';
import { absoluteUrl } from '@/lib/site';
import { fetchStore } from '@/lib/stores';

// The public seller page shows the same seller as /stores/:id; point search engines there.
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const raw = (await params).id;
  if (!/^\d{1,9}$/.test(raw)) return { title: 'Seller not found', robots: { index: false } };
  const { profile, total } = await fetchStore(Number(raw));
  if (!profile) return { title: 'Seller not found', robots: { index: false } };
  const name = profile.displayName?.trim() || 'Suqly seller';
  return {
    title: `${name} | Seller on Suqly`,
    description: profile.sellerBio?.slice(0, 155) || `See ${total} live ads and reviews from ${name} on Suqly, the UAE marketplace.`,
    alternates: { canonical: absoluteUrl(`/stores/${raw}`) },
  };
}

export default async function SellerProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <SellerProfileContent id={id} />;
}
