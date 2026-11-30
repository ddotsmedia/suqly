import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BadgeCheck, CalendarDays, ChevronRight, Crown, MessageSquareText, Star, Store, Tag } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ListingCards from '@/components/ListingCards';
import { absoluteUrl, findCategory } from '@/lib/site';
import { breadcrumbJsonLd, jsonLdHtml } from '@/lib/seo';
import { categoryCounts, fetchStore, initials } from '@/lib/stores';
import HeroBackdrop from '@/components/HeroBackdrop';

export const revalidate = 300;

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ category?: string }> };

function storeId(raw: string): number | null {
  return /^\d{1,9}$/.test(raw) && Number(raw) > 0 ? Number(raw) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = storeId((await params).id);
  if (!id) return { title: 'Store not found' };
  const { profile, total } = await fetchStore(id);
  if (!profile) return { title: 'Store not found', robots: { index: false } };
  const name = profile.displayName?.trim() || 'Suqly store';
  return {
    title: `${name} | Store on Suqly`,
    description: profile.sellerBio?.slice(0, 155) || `Browse ${total} live ads from ${name} on Suqly, the UAE marketplace.`,
    alternates: { canonical: absoluteUrl(`/stores/${id}`) },
  };
}

export default async function StorefrontPage({ params, searchParams }: Props) {
  const id = storeId((await params).id);
  if (!id) notFound();
  const { profile, listings, total } = await fetchStore(id);
  if (!profile) notFound();

  const name = profile.displayName?.trim() || 'Suqly store';
  const tabs = categoryCounts(listings);
  const { category: rawCategory } = await searchParams;
  const category = tabs.some((t) => t.slug === rawCategory) ? rawCategory : undefined;
  const shown = category ? listings.filter((l) => l.category === category) : listings;
  const premium = Boolean(profile.premiumTier && profile.premiumTier !== 'free');
  const joined = profile.joinedAt ? new Date(profile.joinedAt).getFullYear() : null;
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Stores', path: '/stores' },
    { name, path: `/stores/${id}` },
  ];
  const tab = (active: boolean) =>
    `whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${active ? 'bg-purple-700 text-white' : 'bg-white text-gray-700 ring-1 ring-gray-200 hover:ring-purple-300'}`;

  return (
    <main className="min-h-screen bg-gray-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumbJsonLd(crumbs)) }} />
      <Header />
      <section className="relative isolate overflow-hidden bg-linear-to-br from-fuchsia-600 via-purple-700 to-indigo-800 text-white">
        <HeroBackdrop />
        <Store className="pointer-events-none absolute -right-10 -top-10 h-72 w-72 text-white/10" aria-hidden="true" />
        <div className="relative max-w-6xl mx-auto px-4 py-10 md:py-14">
          <nav aria-label="Breadcrumb" className="mb-6">
            <ol className="flex flex-wrap items-center gap-1 text-sm text-white/80">
              <li><Link href="/" className="hover:underline">Home</Link></li>
              <li className="flex items-center gap-1"><ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /><Link href="/stores" className="hover:underline">Stores</Link></li>
              <li className="flex items-center gap-1"><ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /><span aria-current="page">{name}</span></li>
            </ol>
          </nav>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <span className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-3xl bg-white text-3xl font-bold text-purple-700 shadow-xl ring-4 ring-white/40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {profile.avatarUrl ? <img src={profile.avatarUrl} alt="" className="h-full w-full object-cover" /> : initials(name)}
            </span>
            <div className="min-w-0">
              <h1 className="flex flex-wrap items-center gap-2 text-3xl font-extrabold md:text-4xl">
                {name}
                {profile.profileVerified && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-1 text-xs font-semibold"><BadgeCheck className="h-4 w-4" aria-hidden="true" />Verified</span>}
                {premium && <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-xs font-semibold text-amber-950"><Crown className="h-3.5 w-3.5" aria-hidden="true" />Premium</span>}
              </h1>
              {profile.sellerBio && <p className="mt-2 max-w-2xl text-white/90">{profile.sellerBio}</p>}
            </div>
          </div>
          <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { icon: Tag, label: 'Live ads', value: String(total || listings.length) },
              { icon: Store, label: 'Categories', value: String(tabs.length) },
              { icon: MessageSquareText, label: 'Response rate', value: profile.responseRate != null ? `${Math.round(Number(profile.responseRate))}%` : '—' },
              { icon: CalendarDays, label: 'On Suqly since', value: joined ? String(joined) : '—' },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="rounded-2xl bg-white/10 p-4 backdrop-blur-sm ring-1 ring-white/20">
                <dt className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-white/75"><Icon className="h-3.5 w-3.5" aria-hidden="true" />{label}</dt>
                <dd className="mt-1 text-2xl font-bold">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={`/sellers/${id}/reviews`} className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-purple-800 hover:bg-purple-50">
              <Star className="h-4 w-4" aria-hidden="true" /> Reviews
            </Link>
            <Link href={`/sellers/${id}`} className="inline-flex items-center rounded-xl px-4 py-2.5 text-sm font-semibold ring-1 ring-white/50 hover:bg-white/10">Seller profile</Link>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 py-8">
        {tabs.length > 1 && (
          <nav className="mb-6 flex gap-2 overflow-x-auto pb-1" aria-label="Store categories">
            <Link href={`/stores/${id}`} className={tab(!category)} aria-current={!category ? 'page' : undefined}>All ({listings.length})</Link>
            {tabs.map((t) => (
              <Link key={t.slug} href={`/stores/${id}?category=${t.slug}`} className={tab(category === t.slug)} aria-current={category === t.slug ? 'page' : undefined}>
                {findCategory(t.slug)?.name ?? t.slug} ({t.count})
              </Link>
            ))}
          </nav>
        )}
        <ListingCards listings={shown} emptyText="This store has no live ads right now." />
      </section>
      <Footer />
    </main>
  );
}
