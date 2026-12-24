import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MessageCircle, ShieldCheck } from 'lucide-react';
import ArHeader from '@/components/ar/ArHeader';
import ArFooter from '@/components/ar/ArFooter';
import ListingGallery from '@/components/ListingGallery';
import { AR, AR_CATEGORIES, AR_CONDITIONS, AR_EMIRATES, attributeRowsAr, priceAr, timeAgoAr } from '@/i18n/ar';
import { bilingualAlternates } from '@/i18n/meta';
import { API_URL } from '@/lib/site';
import { listingImageUrls } from '@/lib/seo';
import { langAttrs } from '@/lib/text-lang';
import TranslateAdButton from '@/components/TranslateAdButton';
import ContactButtons from '@/components/ContactButtons';

export const revalidate = 300;

async function loadListing(id: string) {
  if (!/^\d+$/.test(id)) return null;
  try {
    const res = await fetch(`${API_URL}/listings/${id}`, { next: { revalidate: 300 } });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data ?? json ?? null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const l = await loadListing(id);
  if (!l) return { title: 'الإعلان غير موجود', robots: { index: false, follow: true } };
  const place = AR_EMIRATES[l.emirate] ?? 'الإمارات';
  const cat = AR_CATEGORIES[l.category]?.name ?? '';
  const images = listingImageUrls(l).slice(0, 4);
  return {
    title: { absolute: `${l.title} | ${cat} في ${place} | سوقلي` },
    description: `${l.title}: ${priceAr(l)}. ${cat} في ${place}. تواصل مع البائع مباشرة على سوقلي.`.slice(0, 160),
    alternates: bilingualAlternates(`/listings/${id}`, 'ar'),
    openGraph: { title: l.title, locale: 'ar_AE', ...(images.length ? { images: images.map((url) => ({ url, alt: l.title })) } : {}) },
  };
}

export default async function ArabicListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const l = await loadListing(id);
  if (!l) notFound();
  const sold = l.status === 'sold';
  const reserved = l.status === 'reserved';
  const rows = attributeRowsAr(l.category, l.attributes);
  const place = [l.community, AR_EMIRATES[l.emirate] ?? l.emirate].filter(Boolean).join('، ');
  const cat = AR_CATEGORIES[l.category];
  const memberSince = l.user?.createdAt ? new Date(l.user.createdAt).toLocaleDateString('ar-AE-u-nu-latn', { month: 'long', year: 'numeric' }) : null;
  const shareUrl = `https://suqly.com/ar/listings/${l.id}`;

  return (
    <>
      <ArHeader />
      <main className="bg-gray-50"><div className="mx-auto max-w-7xl px-4 pb-24 pt-6">
        <nav aria-label="مسار التصفح" className="text-sm text-gray-500">
          <Link href="/ar" className="hover:underline">{AR.home}</Link>
          {cat && <> ‹ <Link href={`/ar/categories/${l.category}`} className="hover:underline">{cat.name}</Link></>}
        </nav>
        <div className="mt-4 grid gap-8 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <ListingGallery images={l.images ?? []} title={l.title} category={l.category} />
            {l.videoUrl && (
              <video src={l.videoUrl} controls preload="metadata" playsInline className="mt-4 aspect-video w-full rounded-xl bg-black" aria-label={`فيديو: ${l.title}`} />
            )}
            {l.description && (
              <section className="mt-6 rounded-3xl bg-white p-5 shadow-xs ring-1 ring-gray-100 sm:p-6" aria-labelledby="ar-desc">
                <h2 id="ar-desc" className="text-lg font-bold text-gray-900">الوصف</h2>
                <p className="mt-2 whitespace-pre-line text-gray-800" {...langAttrs(l.description)}>{l.description}</p>
                <TranslateAdButton title={l.title} description={l.description} target="ar" />
              </section>
            )}
          </div>
          <aside className="lg:col-span-2"><div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-gray-100 sm:p-6 lg:sticky lg:top-20">
            {(sold || reserved) && (
              <p className={`mb-3 inline-block rounded-full px-3 py-1 text-sm font-semibold ${sold ? 'bg-gray-200 text-gray-700' : 'bg-amber-100 text-amber-900'}`}>{sold ? 'تم البيع' : 'محجوز'}</p>
            )}
            <p className="bg-linear-to-l from-blue-700 to-indigo-600 bg-clip-text text-3xl font-extrabold text-transparent sm:text-4xl" dir="auto">{priceAr(l)}</p>
            <h1 className="mt-2 text-2xl font-bold text-gray-900" {...langAttrs(l.title)}>{l.title}</h1>
            {!l.description && <TranslateAdButton title={l.title} description="" target="ar" />}
            <p className="mt-1 text-sm text-gray-500">{[place, timeAgoAr(l.publishedAt ?? l.createdAt)].filter(Boolean).join(' · ')}</p>
            {l.condition && AR_CONDITIONS[l.condition] && <p className="mt-2 text-sm text-gray-700">الحالة: {AR_CONDITIONS[l.condition]}</p>}

            {rows.length > 0 && (
              <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 rounded-2xl bg-linear-to-br from-gray-50 to-white p-4 ring-1 ring-gray-100">
                {rows.map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs text-gray-500">{k}</dt>
                    <dd className="font-semibold text-gray-900" dir="auto">{v}</dd>
                  </div>
                ))}
              </dl>
            )}

            <div className="mt-5">
              {sold ? (
                <p className="rounded-xl bg-gray-100 px-5 py-3 text-center font-semibold text-gray-600">تم بيع هذا الإعلان</p>
              ) : (
                <Link href={`/messages/${l.userId}?listing=${l.id}`} className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700">
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />راسل البائع
                </Link>
              )}
            </div>
            {l.status === 'active' && l.user?.showPhoneContact && l.user?.phoneVerified && (
              <div className="mt-3"><ContactButtons listingId={l.id} lang="ar" size="lg" /></div>
            )}

            <section className="mt-5 rounded-2xl bg-gray-50 p-4 ring-1 ring-gray-100" aria-labelledby="ar-seller">
              <h2 id="ar-seller" className="text-sm text-gray-500">البائع</h2>
              <p className="font-semibold text-gray-900" dir="auto">{l.user?.displayName || 'بائع على سوقلي'}</p>
              {memberSince && <p className="text-sm text-gray-600">عضو منذ {memberSince}</p>}
              <Link href={`/sellers/${l.userId}`} className="mt-2 inline-block text-sm font-semibold text-blue-700 hover:underline">إعلانات البائع الأخرى</Link>
            </section>

            <p className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{AR.safety} <Link href="/safety" className="font-semibold underline">{AR.safetyLink}</Link></span>
            </p>

            <div className="mt-5 flex flex-wrap gap-2 text-sm">
              <a href={`https://wa.me/?text=${encodeURIComponent(`${l.title} - ${priceAr(l)} ${shareUrl}`)}`} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-green-600 px-4 py-2 text-white">مشاركة عبر واتساب</a>
              <Link href={`/listings/${l.id}/report`} className="rounded-lg border px-4 py-2 text-red-600">الإبلاغ عن الإعلان</Link>
              <Link href={`/listings/${l.id}`} hrefLang="en" lang="en" className="rounded-lg border px-4 py-2 text-gray-700">English</Link>
            </div>
            <p className="mt-4 text-xs text-gray-500">الأسئلة والعروض متاحة في <Link href={`/listings/${l.id}`} className="underline">النسخة الإنجليزية</Link> من الإعلان.</p>
          </div></aside>
        </div>
      </div></main>
      <ArFooter />
    </>
  );
}
