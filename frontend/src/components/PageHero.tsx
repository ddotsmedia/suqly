import Link from 'next/link';
import { ChevronRight, type LucideIcon } from 'lucide-react';
import HeroBackdrop from './HeroBackdrop';

// Colourful page header for information and account pages.
export default function PageHero({
  title,
  subtitle,
  icon: Icon,
  gradient = 'from-indigo-950 via-blue-800 to-sky-600',
  crumbs,
  children,
}: {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  gradient?: string;
  crumbs?: { name: string; href?: string }[];
  children?: React.ReactNode;
}) {
  return (
    <section className={`relative isolate overflow-hidden bg-linear-to-br ${gradient} text-white`}>
      <HeroBackdrop />
      {Icon && <Icon className="pointer-events-none absolute -right-8 -top-8 h-64 w-64 text-white/10" aria-hidden="true" />}
      <div className="relative max-w-6xl mx-auto px-4 py-12 md:py-16">
        {crumbs && (
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1 text-sm text-white/80">
              {crumbs.map((c, i) => (
                <li key={c.name} className="flex items-center gap-1">
                  {i > 0 && <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
                  {c.href ? <Link href={c.href} className="hover:text-white hover:underline">{c.name}</Link> : <span aria-current="page" className="font-semibold text-white">{c.name}</span>}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div className={`${crumbs ? 'mt-5' : ''} flex items-center gap-4`}>
          {Icon && (
            <span className="hidden sm:flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/15 shadow-lg ring-1 ring-white/30 backdrop-blur">
              <Icon className="h-8 w-8" aria-hidden="true" />
            </span>
          )}
          <div>
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight">{title}</h1>
            {subtitle && <p className="mt-2 max-w-2xl text-lg text-white/85">{subtitle}</p>}
          </div>
        </div>
        {children && <div className="mt-7">{children}</div>}
      </div>
    </section>
  );
}
