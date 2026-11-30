'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  FileSpreadsheet,
  Eye,
  LayoutGrid,
  Loader2,
  MessageCircle,
  Pencil,
  PlusCircle,
  ShieldCheck,
  Star,
  Gift,
  Tag,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { apiCall } from '@/lib/api';
import AwayMode from '@/components/AwayMode';
import { timeAgo } from '@/lib/site';
import {
  ACTION_REQUEST,
  ListingAction,
  MyListing,
  STATUS_META,
  StatusTab,
  actionsFor,
  summarize,
  tabOf,
  bumpWait,
  daysLeft,
  RENEW_WINDOW_DAYS,
} from '@/lib/seller-dashboard';
import HeroBackdrop from '@/components/HeroBackdrop';

interface Stats {
  averageRating?: number;
  totalReviews?: number;
  responseRate?: number | null;
}

const TABS: { key: StatusTab; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Live' },
  { key: 'draft', label: 'Drafts' },
  { key: 'paused', label: 'Paused' },
  { key: 'sold', label: 'Sold' },
  { key: 'other', label: 'Other' },
];

function price(l: MyListing) {
  if (l.price === null || l.price === undefined || l.price === '') return 'Price on request';
  return `${l.currency || 'AED'} ${Number(l.price).toLocaleString('en-US')}`;
}

function StatTile({ icon: Icon, label, value, hint, tone }: { icon: LucideIcon; label: string; value: string; hint?: string; tone: string }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-lg ring-1 ring-gray-100">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-linear-to-br ${tone} text-white shadow-sm`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <p className="text-sm font-medium text-gray-600">{label}</p>
      </div>
      <p className="mt-3 text-3xl font-bold text-gray-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}

export default function SellerDashboard() {
  const [signedIn, setSignedIn] = useState(true);
  const [name, setName] = useState('');
  const [listings, setListings] = useState<MyListing[] | null>(null);
  const [stats, setStats] = useState<Stats>({});
  const [chats, setChats] = useState<number | null>(null);
  const [tab, setTab] = useState<StatusTab>('all');
  const [pending, setPending] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [credits, setCredits] = useState(0);

  useEffect(() => {
    if (!localStorage.getItem('auth_token')) {
      setSignedIn(false);
      return;
    }
    apiCall('/users/me')
      .then((res) => {
        setName(res.data?.displayName ?? '');
        if (res.data?.id) {
          apiCall(`/users/${res.data.id}/stats`).then((s) => setStats(s.data ?? {})).catch(() => {});
        }
      })
      .catch(() => {});
    apiCall('/listings/mine')
      .then((res) => setListings(Array.isArray(res.data) ? res.data : []))
      .catch(() => {
        setListings([]);
        setError('Could not load your listings. Refresh to try again.');
      });
    apiCall('/referrals/me').then((r) => setCredits(Number(r.data?.credits) || 0)).catch(() => {});
    apiCall('/messages/conversations')
      .then((res) => setChats(Array.isArray(res.data) ? res.data.length : 0))
      .catch(() => setChats(null));
  }, []);

  const { counts, views } = useMemo(() => summarize(listings ?? []), [listings]);
  const shown = useMemo(
    () => (listings ?? []).filter((l) => tab === 'all' || tabOf(l.status) === tab),
    [listings, tab],
  );

  // An extra bump paid with an invite credit, when the free weekly one is used up.
  async function creditBump(listing: MyListing) {
    setError('');
    setPending(listing.id);
    try {
      const res = await apiCall(`/referrals/bump/${listing.id}`, { method: 'POST' });
      setCredits((c) => Math.max(0, c - 1));
      setListings((prev) => (prev ?? []).map((l) => (l.id === listing.id ? { ...l, publishedAt: res?.data?.publishedAt ?? l.publishedAt } : l)));
    } catch {
      setError(`Could not bump "${listing.title}". Try again.`);
    } finally {
      setPending(null);
    }
  }

  async function run(listing: MyListing, action: ListingAction) {
    if (action === 'mark-sold' && !window.confirm(`Mark "${listing.title}" as sold? Buyers will no longer see it.`)) return;
    setError('');
    setPending(listing.id);
    const req = ACTION_REQUEST[action];
    try {
      const res = await apiCall(req.path(listing.id), { method: req.method });
      const status = res?.data?.status;
      setListings((prev) =>
        (prev ?? []).map((l) => (l.id === listing.id ? { ...l, status: status ?? l.status, publishedAt: res?.data?.publishedAt ?? l.publishedAt } : l)),
      );
    } catch {
      setError(`Could not ${req.label.toLowerCase()} "${listing.title}". Try again.`);
    } finally {
      setPending(null);
    }
  }

  if (!signedIn) {
    return (
      <main className="min-h-screen bg-gray-50">
        <Header />
        <section className="max-w-xl mx-auto px-4 py-16">
          <div className="rounded-3xl bg-white p-10 text-center shadow-xs ring-1 ring-gray-100">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br from-blue-600 to-purple-600 text-white shadow-lg">
              <LayoutGrid className="h-8 w-8" aria-hidden="true" />
            </span>
            <h1 className="mt-6 text-2xl font-bold text-gray-900">Sign in to see your dashboard</h1>
            <p className="mt-2 text-gray-600">Manage your ads, see views and reply to buyers in one place.</p>
            <Link
              href="/auth?next=/seller/dashboard"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-purple-600 px-6 py-3 font-semibold text-white shadow-md hover:shadow-lg"
            >
              Sign in <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
        <Footer />
      </main>
    );
  }

  const rating = stats.totalReviews ? `${(stats.averageRating ?? 0).toFixed(1)}` : '—';

  return (
    <main className="min-h-screen bg-gray-50">
      <Header />

      <section className="relative isolate overflow-hidden bg-linear-to-br from-blue-700 via-indigo-700 to-purple-700 text-white">
        <HeroBackdrop />
        <div className="absolute -left-20 -bottom-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
        <div className="relative max-w-6xl mx-auto px-4 pt-10 pb-28 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-sm font-medium text-blue-100">Seller dashboard</p>
            <h1 className="mt-1 text-3xl md:text-4xl font-bold">{name ? `Welcome back, ${name}` : 'Welcome back'}</h1>
            <p className="mt-2 text-blue-100">Your ads, views and buyer chats at a glance.</p>
          </div>
          <Link
            href="/sell/new"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 font-semibold text-gray-900 shadow-lg hover:bg-amber-300"
          >
            <PlusCircle className="h-5 w-5" aria-hidden="true" /> Post a new ad
          </Link>
        </div>
      </section>

      <section className="relative z-10 max-w-6xl mx-auto px-4 -mt-20">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatTile icon={Tag} label="Live ads" value={listings ? String(counts.active) : '…'} hint={`${counts.all} in total · ${counts.draft} drafts`} tone="from-emerald-500 to-teal-500" />
          <StatTile icon={Eye} label="Total views" value={listings ? views.toLocaleString('en-US') : '…'} hint="Across all your ads" tone="from-blue-500 to-indigo-500" />
          <StatTile icon={MessageCircle} label="Conversations" value={chats === null ? '—' : String(chats)} hint="Buyers who messaged you" tone="from-pink-500 to-rose-500" />
          <StatTile
            icon={Star}
            label="Rating"
            value={rating}
            hint={stats.totalReviews ? `${stats.totalReviews} reviews${stats.responseRate != null ? ` · ${stats.responseRate}% replies in 24 h` : ''}` : 'No reviews yet'}
            tone="from-amber-500 to-orange-500"
          />
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 py-10 grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 rounded-3xl bg-white p-5 md:p-6 shadow-xs ring-1 ring-gray-100">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-gray-900">My ads</h2>
            <div className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1" role="tablist" aria-label="Filter by status">
              {TABS.filter((t) => t.key !== 'other' || counts.other > 0).map((t) => (
                <button
                  key={t.key}
                  role="tab"
                  aria-selected={tab === t.key}
                  onClick={() => setTab(t.key)}
                  className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                    tab === t.key ? 'bg-white text-indigo-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {t.label} <span className="text-xs text-gray-400">{counts[t.key]}</span>
                </button>
              ))}
            </div>
          </div>

          {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">{error}</p>}

          {listings === null ? (
            <div className="flex justify-center py-16 text-gray-400"><Loader2 className="h-6 w-6 animate-spin" aria-label="Loading" /></div>
          ) : shown.length === 0 ? (
            <div className="py-14 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <Tag className="h-7 w-7" aria-hidden="true" />
              </span>
              <p className="mt-4 font-semibold text-gray-900">{counts.all === 0 ? 'You have no ads yet' : 'Nothing here'}</p>
              <p className="mt-1 text-sm text-gray-500">
                {counts.all === 0 ? 'Post your first ad in about two minutes. It is free.' : 'No ads with this status.'}
              </p>
              {counts.all === 0 && (
                <Link href="/sell/new" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-purple-600 px-5 py-2.5 font-semibold text-white shadow-sm">
                  <PlusCircle className="h-4 w-4" aria-hidden="true" /> Post an ad
                </Link>
              )}
            </div>
          ) : (
            <ul className="mt-5 divide-y divide-gray-100">
              {shown.map((l) => {
                const img = l.images?.[0];
                const src = img?.thumbnailUrl || img?.fullUrl || img?.imageUrl;
                const meta = STATUS_META[l.status] ?? { label: l.status, badge: 'bg-gray-100 text-gray-700' };
                const busy = pending === l.id;
                return (
                  <li key={l.id} className="flex flex-col sm:flex-row sm:items-center gap-4 py-4">
                    <Link href={`/listings/${l.id}`} className="flex min-w-0 flex-1 items-center gap-4 group">
                      <span className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                        {src ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" />
                        ) : (
                          <span className="flex h-full items-center justify-center text-xs text-gray-400">No photo</span>
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${meta.badge}`}>{meta.label}</span>
                        <span className="mt-1 block truncate font-semibold text-gray-900 group-hover:text-indigo-700">{l.title}</span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-gray-500">
                          <span className="font-semibold text-gray-800">{price(l)}</span>
                          <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" aria-hidden="true" />{Number(l.viewCount) || 0}</span>
                          <span>{timeAgo(l.publishedAt ?? l.createdAt)}</span>
                          {(() => {
                            const left = (l.status === 'active' || l.status === 'reserved') ? daysLeft(l.expiresAt) : null;
                            return left !== null && left <= RENEW_WINDOW_DAYS ? (
                              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">{left <= 0 ? 'Ends today' : `Ends in ${left} day${left === 1 ? '' : 's'}`}</span>
                            ) : null;
                          })()}
                        </span>
                      </span>
                    </Link>
                    <div className="flex flex-wrap gap-2 sm:justify-end">
                      <Link
                        href={`/listings/${l.id}/edit`}
                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                      </Link>
                      {actionsFor(l.status, l.expiresAt).map((a) => {
                        const wait = a === 'bump' ? bumpWait(l.publishedAt) : 0;
                        if (wait > 0 && credits > 0) {
                          return (
                            <button key={a} type="button" disabled={busy} onClick={() => creditBump(l)} title="Use an invite credit to move this ad back to the top now" className="rounded-lg bg-fuchsia-50 px-3 py-1.5 text-sm font-semibold text-fuchsia-800 hover:bg-fuchsia-100 disabled:opacity-50">
                              {busy ? '…' : `Bump now (${credits} invite credit${credits === 1 ? '' : 's'})`}
                            </button>
                          );
                        }
                        return (
                        <button
                          key={a}
                          type="button"
                          disabled={busy || wait > 0}
                          title={a === 'bump' ? (wait > 0 ? `You can bump this ad again in ${wait} day${wait === 1 ? '' : 's'}` : 'Move this ad back to the top of the newest listings, free once a week') : undefined}
                          onClick={() => run(l, a)}
                          className={`rounded-lg px-3 py-1.5 text-sm font-semibold disabled:opacity-50 ${
                            a === 'publish' || a === 'resume' || a === 'renew'
                              ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                              : a === 'bump'
                                ? 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                              : a === 'mark-sold'
                                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                : 'border border-gray-200 text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          {busy ? '…' : wait > 0 ? `Bump in ${wait}d` : ACTION_REQUEST[a].label}
                        </button>
                        );
                      })}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <aside className="space-y-4">
          {listings && listings.length > 0 && (
            <AwayMode
              listings={listings}
              onChange={(ids, status) => setListings((prev) => (prev ?? []).map((l) => (ids.includes(l.id) ? { ...l, status } : l)))}
            />
          )}
          <nav className="rounded-3xl bg-white p-5 shadow-xs ring-1 ring-gray-100" aria-label="Seller shortcuts">
            <h2 className="font-bold text-gray-900">Shortcuts</h2>
            <ul className="mt-3 space-y-1">
              {[
                { href: '/seller/performance', icon: BarChart3, label: 'Ad performance' },
                { href: '/seller/bulk-upload', icon: FileSpreadsheet, label: 'Bulk upload (CSV)' },
                { href: '/invite', icon: Gift, label: 'Invite friends' },
                { href: '/messages', icon: MessageCircle, label: 'Messages' },
                { href: '/offers', icon: Tag, label: 'Offers' },
                { href: '/seller/verification', icon: ShieldCheck, label: 'Get verified' },
                { href: '/account', icon: Pencil, label: 'Account settings' },
                { href: '/listings', icon: TrendingUp, label: 'See what is selling' },
              ].map((s) => (
                <li key={s.href}>
                  <Link href={s.href} className="flex items-center gap-3 rounded-xl px-3 py-2.5 font-medium text-gray-700 hover:bg-indigo-50 hover:text-indigo-700">
                    <s.icon className="h-4 w-4" aria-hidden="true" /> {s.label}
                    <ArrowRight className="ml-auto h-4 w-4 text-gray-300" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {counts.draft > 0 && (
            <div className="rounded-3xl bg-linear-to-br from-amber-50 to-orange-50 p-5 ring-1 ring-amber-100">
              <p className="font-semibold text-amber-900">
                {counts.draft} {counts.draft === 1 ? 'draft is' : 'drafts are'} not live yet
              </p>
              <p className="mt-1 text-sm text-amber-800">Publish them so buyers can find them.</p>
              <button type="button" onClick={() => setTab('draft')} className="mt-3 text-sm font-semibold text-amber-900 underline">
                Show drafts
              </button>
            </div>
          )}
        </aside>
      </section>
      <Footer />
    </main>
  );
}
