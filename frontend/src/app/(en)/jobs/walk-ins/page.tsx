import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarDays, Clock, MapPin } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PageHero from '@/components/PageHero';
import AddToCalendar from '@/components/jobs/AddToCalendar';
import { absoluteUrl, API_URL, EMIRATES, findEmirate, ListingSummary, readListingsBody } from '@/lib/site';
import { keywordsFor } from '@/lib/seo';
import { walkInDay } from '@/lib/verticals';

export const metadata: Metadata = {
  title: 'Walk-in interviews in the UAE: dates in Dubai, Abu Dhabi, Sharjah',
  description: 'Upcoming walk-in interviews by date and emirate, with time, place and a button to add each one to your calendar.',
  keywords: keywordsFor('walk in interview Dubai', 'walk in interview Abu Dhabi', 'walk in interview Sharjah', 'walk in interview tomorrow UAE'),
  alternates: { canonical: absoluteUrl('/jobs/walk-ins') },
};

async function load(emirate?: string): Promise<ListingSummary[] | null> {
  const q = new URLSearchParams({ category: 'jobs', walkIn: 'true', limit: '100' });
  if (emirate) q.set('emirate', emirate);
  try {
    const res = await fetch(`${API_URL}/listings?${q}`, { next: { revalidate: 300 } });
    return res.ok ? readListingsBody(await res.json()).items : null;
  } catch {
    return null;
  }
}

const text = (v: unknown) => (typeof v === 'string' ? v : undefined);

export default async function WalkInsPage({ searchParams }: { searchParams: Promise<{ emirate?: string }> }) {
  const sp = await searchParams;
  const emirate = sp.emirate && findEmirate(sp.emirate) ? sp.emirate : undefined;
  const ads = await load(emirate);

  // Soonest first; ads without a date go last.
  const days = new Map<string, ListingSummary[]>();
  for (const ad of [...(ads ?? [])].sort((a, b) => String(a.attributes?.walkInDate ?? '9999').localeCompare(String(b.attributes?.walkInDate ?? '9999')))) {
    const day = text(ad.attributes?.walkInDate) ?? '';
    days.set(day, [...(days.get(day) ?? []), ad]);
  }
  const chip = (active: boolean) => `whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ring-1 ${active ? 'bg-violet-600 text-white ring-violet-600' : 'bg-white text-gray-700 ring-gray-200 hover:ring-violet-400'}`;

  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <PageHero title="Walk-in interviews" subtitle="Go in person on the date. No booking needed." icon={CalendarDays} gradient="from-violet-700 to-indigo-600" crumbs={[{ name: 'Home', href: '/' }, { name: 'Jobs', href: '/jobs' }, { name: 'Walk-ins' }]} />
      <div className="mx-auto max-w-4xl px-4 py-8">
        <nav aria-label="By emirate" className="flex gap-2 overflow-x-auto pb-1">
          <Link href="/jobs/walk-ins" className={chip(!emirate)}>All UAE</Link>
          {EMIRATES.map((e) => <Link key={e.slug} href={`/jobs/walk-ins?emirate=${e.slug}`} className={chip(emirate === e.slug)}>{e.name}</Link>)}
        </nav>
        <p className="mt-4 text-sm text-gray-600">Never pay to attend an interview or to get a job. Check the time and place with the employer before you travel.</p>

        {ads === null ? (
          <p className="mt-10 text-center text-gray-600">Could not load the walk-ins. Please refresh.</p>
        ) : !days.size ? (
          <p className="mt-10 text-center text-gray-600">No upcoming walk-ins here. <Link href="/jobs" className="font-semibold text-violet-700 hover:underline">See all jobs</Link></p>
        ) : (
          [...days].map(([day, list]) => (
            <section key={day || 'undated'} className="mt-8">
              <h2 className="text-lg font-bold text-gray-900">{day ? walkInDay(day) : 'Date in the ad'}</h2>
              <ul className="mt-3 space-y-3">
                {list.map((ad) => {
                  const a = ad.attributes ?? {};
                  const place = text(a.walkInPlace);
                  const time = text(a.walkInTime);
                  return (
                    <li key={ad.id} className="rounded-2xl bg-white p-4 shadow-xs ring-1 ring-gray-200">
                      <Link href={`/listings/${ad.id}`} className="font-bold text-gray-900 hover:underline">{ad.title}</Link>
                      <p className="text-sm text-gray-600">{[text(a.company), findEmirate(ad.emirate ?? '')?.name].filter(Boolean).join(' · ')}</p>
                      {time && <p className="mt-1 flex items-center gap-1.5 text-sm text-gray-700"><Clock className="h-4 w-4" aria-hidden="true" /> {time}</p>}
                      {place && <p className="flex items-center gap-1.5 text-sm text-gray-700"><MapPin className="h-4 w-4" aria-hidden="true" /> {place}</p>}
                      {day && <div className="mt-3"><AddToCalendar event={{ id: ad.id, title: ad.title, date: day, time, place, url: absoluteUrl(`/listings/${ad.id}`) }} /></div>}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </div>
      <Footer />
    </main>
  );
}
