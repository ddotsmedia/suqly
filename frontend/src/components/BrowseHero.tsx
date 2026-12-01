import Link from 'next/link';
import { ChevronRight, PlusCircle, Search, type LucideIcon } from 'lucide-react';
import VoiceSearchButton from '@/components/VoiceSearchButton';
import HeroBackdrop from './HeroBackdrop';

interface Crumb {
  name: string;
  href?: string;
}

// Hero used by category and emirate pages. The search box sends people to /listings with
// the page's category/emirate already applied, so a search never loses the page's scope.
export default function BrowseHero({
  crumbs,
  title,
  subtitle,
  icon: Icon,
  gradient,
  scope,
  searchLabel,
  stats,
  chips,
}: {
  crumbs: Crumb[];
  title: string;
  subtitle: string;
  icon: LucideIcon;
  gradient: string;
  scope: { category?: string; emirate?: string };
  searchLabel: string;
  // Optional live numbers shown as glass tiles, and quick links under the search.
  stats?: { label: string; value: string | number }[];
  chips?: { label: string; href: string }[];
}) {
  return (
    <section className={`relative isolate overflow-hidden bg-linear-to-br ${gradient} text-white`}>
      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/30 to-black/0" aria-hidden="true" />
      <HeroBackdrop />
      <Icon className="pointer-events-none absolute -right-10 -top-10 h-72 w-72 text-white/10" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-16 bottom-0 h-56 w-56 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
      <div className="relative max-w-6xl mx-auto px-4 py-12 md:py-16">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1 text-sm text-white/80">
            {crumbs.map((c, i) => (
              <li key={c.name} className="flex items-center gap-1">
                {i > 0 && <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
                {c.href ? (
                  <Link href={c.href} className="hover:text-white hover:underline">{c.name}</Link>
                ) : (
                  <span aria-current="page" className="font-semibold text-white">{c.name}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-5 flex items-center gap-4">
          <span className="hidden sm:flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/20 shadow-lg ring-1 ring-white/30 backdrop-blur-sm">
            <Icon className="h-8 w-8" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight drop-shadow-sm">{title}</h1>
            <p className="mt-2 max-w-2xl text-white/85">{subtitle}</p>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <form action="/listings" method="get" role="search" className="flex flex-1 items-center gap-2 rounded-2xl bg-white p-2 shadow-xl">
            {scope.category && <input type="hidden" name="category" value={scope.category} />}
            {scope.emirate && <input type="hidden" name="emirate" value={scope.emirate} />}
            <Search className="ml-2 h-5 w-5 shrink-0 text-gray-400" aria-hidden="true" />
            <label className="sr-only" htmlFor="browse-q">{searchLabel}</label>
            <input
              id="browse-q"
              name="q"
              placeholder={searchLabel}
              className="min-w-0 flex-1 bg-transparent px-1 py-2 text-gray-900 placeholder:text-gray-400 focus:outline-hidden"
            />
            <VoiceSearchButton />
            <button type="submit" className="rounded-xl bg-gray-900 px-5 py-2.5 font-semibold text-white hover:bg-gray-800">
              Search
            </button>
          </form>
          <Link
            href="/sell/new"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 py-3 font-semibold text-gray-900 shadow-xl hover:bg-amber-300"
          >
            <PlusCircle className="h-5 w-5" aria-hidden="true" /> Post an ad
          </Link>
        </div>
        {chips && chips.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-white/75">Popular:</span>
            {chips.map((c) => (
              <Link key={c.href} href={c.href} className="rounded-full bg-white/15 px-3 py-1 text-white ring-1 ring-white/25 hover:bg-white/25">{c.label}</Link>
            ))}
          </div>
        )}
        {stats && stats.length > 0 && (
          <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur">
                <dt className="text-sm text-white/80">{s.label}</dt>
                <dd className="mt-1 text-2xl font-bold">{typeof s.value === 'number' ? s.value.toLocaleString('en-US') : s.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
