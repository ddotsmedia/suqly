import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Car } from 'lucide-react';
import BrowseHero from '@/components/BrowseHero';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import VerticalBrowser from '@/components/VerticalBrowser';
import { absoluteUrl } from '@/lib/site';
import { breadcrumbJsonLd, jsonLdHtml, keywordsFor } from '@/lib/seo';
import { BODY_SEO, BODY_SLUGS, bodySeo } from '@/lib/seo-keywords';

type Params = Promise<{ type: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return BODY_SLUGS.map((type) => ({ type }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { type } = await params;
  const seo = bodySeo(type);
  if (!seo) return { title: 'Not found' };
  return {
    title: seo.title,
    description: seo.description,
    keywords: keywordsFor(...seo.keywords),
    alternates: { canonical: absoluteUrl(`/motors/body/${type}`) },
  };
}

export default async function BodyTypePage({ params }: { params: Params }) {
  const { type } = await params;
  const seo = bodySeo(type);
  if (!seo) notFound();
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Motors', path: '/motors' },
    { name: seo.heading, path: `/motors/body/${type}` },
  ];
  return (
    <main className="min-h-screen bg-gray-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumbJsonLd(crumbs)) }} />
      <Header />
      <BrowseHero
        crumbs={crumbs.map((c, i) => (i === crumbs.length - 1 ? { name: c.name } : { name: c.name, href: c.path }))}
        title={seo.title}
        subtitle={seo.description}
        icon={Car}
        gradient="from-blue-600 to-indigo-700"
        scope={{ category: 'motors' }}
        searchLabel="Search cars by make or model"
      />
      <nav aria-label="Other body types" className="max-w-7xl mx-auto px-4 pt-6">
        <ul className="flex gap-2 overflow-x-auto pb-1">
          {BODY_SLUGS.filter((t) => t !== type).map((t) => (
            <li key={t}>
              <Link href={`/motors/body/${t}`} className="inline-block whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-700 ring-1 ring-gray-200 hover:ring-blue-400">
                {BODY_SEO[t].plural}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <Suspense>
        <VerticalBrowser vertical="motors" fixed={{ bodyType: type }} />
      </Suspense>
      <Footer />
    </main>
  );
}
