import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import ArticleBody from '@/components/ArticleBody';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { absoluteUrl, SITE_URL } from '@/lib/site';
import { breadcrumbJsonLd, jsonLdHtml } from '@/lib/seo';
import { ARTICLES, directAnswer, findArticle, readingMinutes, relatedArticles } from '@/lib/blog';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

const formatDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = findArticle((await params).slug);
  if (!a) return { title: 'Article not found' };
  const url = absoluteUrl(`/blog/${a.slug}`);
  return {
    title: a.title,
    description: a.description,
    alternates: { canonical: url },
    openGraph: { type: 'article', title: a.title, description: a.description, url, publishedTime: a.published, modifiedTime: a.updated ?? a.published },
  };
}

export default async function ArticlePage({ params }: Props) {
  const a = findArticle((await params).slug);
  if (!a) notFound();
  const path = `/blog/${a.slug}`;
  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: a.title,
    description: a.description,
    datePublished: a.published,
    dateModified: a.updated ?? a.published,
    mainEntityOfPage: absoluteUrl(path),
    author: { '@type': 'Organization', name: 'Suqly', url: SITE_URL },
    publisher: { '@type': 'Organization', name: 'Suqly', url: SITE_URL },
  };
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Blog', path: '/blog' }, { name: a.title, path }];

  return (
    <main className="min-h-screen bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(articleLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumbJsonLd(crumbs)) }} />
      <Header />
      <article className="max-w-3xl mx-auto px-4 py-10 md:py-14">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1 text-sm text-gray-500">
            <li><Link href="/" className="hover:underline">Home</Link></li>
            <li className="flex items-center gap-1"><ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /><Link href="/blog" className="hover:underline">Blog</Link></li>
            <li className="flex items-center gap-1"><ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /><span>{a.topic}</span></li>
          </ol>
        </nav>
        <h1 className="mt-5 text-3xl font-extrabold leading-tight text-gray-900 md:text-5xl">{a.title}</h1>
        <p className="mt-4 text-xl text-gray-600">{a.description}</p>
        <section className="mt-6 rounded-2xl bg-blue-50 p-5" aria-labelledby="quick-answer">
          <h2 id="quick-answer" className="text-xl font-bold text-gray-900">{a.question}</h2>
          <p className="mt-2 text-gray-800">{directAnswer(a)}</p>
        </section>
        <nav className="mt-4" aria-label="In this article">
          <p className="text-sm font-semibold text-gray-700">In this article</p>
          <ul className="mt-1 list-disc ps-5 text-sm text-gray-600">
            {a.body.filter((b) => b.type === 'h2').map((b) => <li key={(b as { text: string }).text}>{(b as { text: string }).text}</li>)}
          </ul>
        </nav>
        <p className="mt-4 text-sm text-gray-500">
          By the Suqly team · <time dateTime={a.published}>{formatDate(a.published)}</time> · {readingMinutes(a)} min read
        </p>
        <hr className="my-8 border-gray-100" />
        <ArticleBody body={a.body} />
      </article>
      <section className="border-t border-gray-100 bg-gray-50">
        <div className="max-w-5xl mx-auto px-4 py-10">
          <h2 className="text-xl font-bold text-gray-900">Keep reading</h2>
          <ul className="mt-4 grid gap-4 md:grid-cols-3">
            {relatedArticles(a).map((r) => (
              <li key={r.slug}>
                <Link href={`/blog/${r.slug}`} className="block h-full rounded-2xl bg-white p-5 ring-1 ring-gray-100 hover:shadow-md">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{r.topic}</p>
                  <p className="mt-1 font-bold text-gray-900">{r.title}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <Footer />
    </main>
  );
}
