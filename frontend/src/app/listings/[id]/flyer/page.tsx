import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import QRCode from 'qrcode';
import PrintButton from './print-button';
import { absoluteUrl, API_URL, findEmirate, primaryImage } from '@/lib/site';
import { attributeRows, priceSuffix } from '@/lib/verticals';

// A printable A4 "For sale / For rent" flyer with a QR code to the ad, for car windows and
// building noticeboards. Not for search engines.
export const metadata: Metadata = { title: 'Print flyer', robots: { index: false, follow: false } };

async function loadListing(id: string) {
  if (!/^\d{1,9}$/.test(id)) return null;
  try {
    const res = await fetch(`${API_URL}/listings/${id}`, { next: { revalidate: 300 } });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data ?? null;
  } catch {
    return null;
  }
}

export default async function FlyerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const listing = await loadListing(id);
  if (!listing || listing.status !== 'active') notFound();

  const url = absoluteUrl(`/listings/${listing.id}?utm_source=flyer`);
  const qr = await QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#111827', light: '#ffffff' } });
  const image = primaryImage(listing);
  const rent = listing.attributes?.purpose === 'rent';
  const price = listing.price == null || Number(listing.price) <= 0 ? 'Price on request' : `${listing.currency || 'AED'} ${Number(listing.price).toLocaleString('en-US')}${priceSuffix(listing.category, listing.attributes)}`;
  const details = attributeRows(listing.category, listing.attributes, listing.subcategory).slice(0, 6);
  const where = [listing.community, findEmirate(listing.emirate)?.name].filter(Boolean).join(', ');

  return (
    <main className="min-h-screen bg-gray-100 print:bg-white">
      <div className="mx-auto max-w-[210mm] px-4 py-6 print:hidden">
        <PrintButton listingId={listing.id} />
      </div>
      <article className="mx-auto flex min-h-[287mm] max-w-[210mm] flex-col bg-white p-[12mm] shadow-lg print:min-h-0 print:shadow-none">
        <p className="text-center text-[64px] font-black uppercase leading-none tracking-tight text-gray-900">{rent ? 'For rent' : 'For sale'}</p>
        <h1 className="mt-6 text-center text-4xl font-extrabold leading-tight text-gray-900">{listing.title}</h1>
        <p className="mt-3 text-center text-5xl font-black text-blue-700">{price}</p>
        {where && <p className="mt-2 text-center text-xl text-gray-600">{where}</p>}
        {image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="mx-auto mt-6 max-h-[90mm] w-full rounded-xl object-cover" />
        )}
        {details.length > 0 && (
          <dl className="mt-6 grid grid-cols-3 gap-3 text-center">
            {details.map((d) => (
              <div key={d.label} className="rounded-lg border-2 border-gray-200 p-3">
                <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">{d.label}</dt>
                <dd className="mt-1 text-xl font-bold text-gray-900">{d.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="mt-auto flex flex-col items-center gap-6 border-t-4 border-gray-900 pt-6 text-center sm:flex-row sm:text-left print:flex-row print:text-left">
          <div className="h-[45mm] w-[45mm] shrink-0" aria-label="QR code linking to the ad" dangerouslySetInnerHTML={{ __html: qr }} />
          <div>
            <p className="text-3xl font-extrabold text-gray-900">Scan for photos and to chat with the seller</p>
            <p className="mt-2 break-all text-lg text-gray-600">or visit {absoluteUrl(`/listings/${listing.id}`).replace(/^https?:\/\//, '')}</p>
            <p className="mt-3 text-2xl font-black text-blue-700">Suqly</p>
          </div>
        </div>
      </article>
    </main>
  );
}
