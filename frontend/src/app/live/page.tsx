import type { Metadata } from 'next';
import Link from 'next/link';
import { Radio } from 'lucide-react';
import LiveSessionCard from '@/components/LiveSessionCard';
import PageHero from '@/components/PageHero';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

// Live selling has no backend yet (there is no /live-sessions API), so keep it out of search.
export const metadata: Metadata = { title: 'Live selling', robots: { index: false, follow: true } };

interface LiveSession {
  id: number;
  title: string;
  sellerName: string;
  status: 'live' | 'scheduled';
  viewerCount: number;
  thumbnail?: string;
  startTime?: string;
  category?: string;
}

async function getLiveSessions(): Promise<LiveSession[]> {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/live-sessions`, {
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const body = await res.json();
    // Accept a bare array or the API's usual { data: [...] } wrapper; anything else means none.
    const list = Array.isArray(body) ? body : body?.data;
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export default async function LivePage() {
  const sessions = await getLiveSessions();

  const liveSessions = sessions.filter((s) => s.status === 'live');
  const scheduledSessions = sessions.filter((s) => s.status === 'scheduled');

  return (
    <main className="min-h-screen bg-linear-to-b from-gray-50 to-white">
      <Header />
      <PageHero title="Live selling" subtitle="Join sellers in real-time livestreams and shop exclusive deals." icon={Radio} gradient="from-rose-900 via-red-700 to-orange-500" crumbs={[{ name: 'Home', href: '/' }, { name: 'Live' }]} />

      <div className="max-w-7xl mx-auto px-4 py-12">
        {/* Live Now Section */}
        {liveSessions.length > 0 && (
          <section className="mb-16">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-3 h-3 bg-red-600 rounded-full animate-pulse"></div>
              <h2 className="text-3xl font-bold text-gray-900">Live Now ({liveSessions.length})</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {liveSessions.map((session) => (
                <LiveSessionCard key={session.id} session={session} />
              ))}
            </div>
          </section>
        )}

        {/* Scheduled Sessions */}
        {scheduledSessions.length > 0 && (
          <section>
            <h2 className="text-3xl font-bold text-gray-900 mb-8">Upcoming Sessions</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {scheduledSessions.map((session) => (
                <LiveSessionCard key={session.id} session={session} />
              ))}
            </div>
          </section>
        )}

        {/* Empty State */}
        {sessions.length === 0 && (
          <div className="rounded-3xl bg-white py-16 text-center ring-1 ring-gray-100">
            <span className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br from-rose-100 to-orange-100 text-rose-500"><Radio className="h-8 w-8" aria-hidden="true" /></span>
            <p className="text-gray-900 text-lg font-semibold">No live sessions right now</p>
            <p className="mt-1 text-gray-600">Check back later, or <Link href="/listings" className="font-semibold text-blue-700 hover:underline">browse all listings</Link>.</p>
          </div>
        )}
      </div>
      <Footer />
    </main>
  );
}
