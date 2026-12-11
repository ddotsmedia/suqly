import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import {
  ArrowRight, BadgeCheck, Banknote, Bell, BookOpen, Briefcase, Building2, Calculator, CalendarDays, ClipboardList, Clock, Flag, HardHat,
  Laptop, MapPin, Megaphone, Plane, Scissors, Search, ShieldAlert, ShieldCheck, ShoppingBag, Sparkles, SprayCan, Sprout, Stethoscope,
  TrendingUp, Truck, UserRound, UtensilsCrossed, Warehouse, Wifi, Wrench, GraduationCap, Send, FileText, Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import VerticalBrowser from '@/components/VerticalBrowser';
import { absoluteUrl, API_URL, EMIRATES, type ListingSummary } from '@/lib/site';
import { breadcrumbJsonLd, jsonLdHtml, keywordsFor } from '@/lib/seo';
import { JOB_SECTORS, walkInDay } from '@/lib/verticals';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Jobs in the UAE: Dubai, Abu Dhabi, Sharjah',
  description: 'Latest jobs in the UAE from employers and recruiters. Filter by sector, salary, visa and walk-in interviews, check verified employers, and apply for free.',
  keywords: keywordsFor('jobs in UAE', 'jobs in Dubai', 'jobs in Abu Dhabi', 'jobs in Sharjah', 'walk in interview Dubai', 'driver jobs Dubai', 'sales jobs Dubai', 'jobs with visa UAE', 'part time jobs Dubai'),
  alternates: { canonical: absoluteUrl('/jobs') },
};

type Overview = {
  totals: { jobs: number; newToday: number; withVisa: number; remote: number; walkIns: number; verifiedEmployers: number };
  bySector: { key: string; count: number }[];
  byEmirate: { key: string; count: number }[];
  employers: { slug: string; companyName: string; emirate: string | null; jobs: number }[];
  walkIns: ListingSummary[];
};

const EMPTY: Overview = { totals: { jobs: 0, newToday: 0, withVisa: 0, remote: 0, walkIns: 0, verifiedEmployers: 0 }, bySector: [], byEmirate: [], employers: [], walkIns: [] };

async function load(): Promise<Overview> {
  try {
    const r = await fetch(`${API_URL}/job-insights/overview`, { next: { revalidate: 300 } });
    if (r.ok) return { ...EMPTY, ...(await r.json()).data };
  } catch {
    /* the page still works without the numbers */
  }
  return EMPTY;
}

// Icon and colour per sector, for the sector tiles.
const SECTOR_STYLE: Record<string, [LucideIcon, string]> = {
  sales: [TrendingUp, 'bg-rose-100 text-rose-700'],
  admin: [ClipboardList, 'bg-slate-100 text-slate-700'],
  accounting: [Calculator, 'bg-emerald-100 text-emerald-700'],
  it: [Laptop, 'bg-indigo-100 text-indigo-700'],
  engineering: [Wrench, 'bg-orange-100 text-orange-700'],
  construction: [HardHat, 'bg-amber-100 text-amber-800'],
  hospitality: [UtensilsCrossed, 'bg-pink-100 text-pink-700'],
  retail: [ShoppingBag, 'bg-fuchsia-100 text-fuchsia-700'],
  driving: [Truck, 'bg-sky-100 text-sky-700'],
  healthcare: [Stethoscope, 'bg-teal-100 text-teal-700'],
  education: [GraduationCap, 'bg-violet-100 text-violet-700'],
  marketing: [Megaphone, 'bg-purple-100 text-purple-700'],
  security: [ShieldCheck, 'bg-blue-100 text-blue-700'],
  cleaning: [SprayCan, 'bg-cyan-100 text-cyan-700'],
  beauty: [Scissors, 'bg-red-100 text-red-700'],
  logistics: [Warehouse, 'bg-lime-100 text-lime-800'],
};

const QUICK: [string, string, LucideIcon][] = [
  ['visa=true', 'Visa provided', Plane],
  ['walkIn=true', 'Walk-in interviews', CalendarDays],
  ['workMode=remote', 'Remote', Wifi],
  ['jobType=part_time', 'Part time', Clock],
  ['experience=entry', 'No experience', Sprout],
  ['verifiedEmployer=true', 'Verified employers', BadgeCheck],
  ['nationals=true', 'UAE nationals', Flag],
];

const POPULAR = ['Driver', 'Accountant', 'Sales executive', 'Receptionist', 'Nurse', 'Cashier', 'Electrician', 'Teacher'];

const FAQ: [string, string][] = [
  ['Is it free to apply for jobs on Suqly?', 'Yes. Creating a job profile, uploading your CV and applying are free. Employers also post jobs for free.'],
  ['How do I know an employer is real?', 'Look for the "Verified employer" badge: Suqly has checked that company\'s UAE trade licence. Real employers never ask you to pay for a job, visa or training, open a bank account or move money.'],
  ['Can I find jobs with a visa provided?', 'Yes. Use the "Visa provided" filter to see only jobs where the employer arranges your work permit and residence visa.'],
  ['What is a walk-in interview?', 'An open interview at a set date, time and place, where you go in person without booking. Use the "Walk-in interviews" filter to see upcoming ones.'],
  ['How do I get new jobs by alert?', 'Choose your filters, for example a sector and emirate, then press "Get job alerts". We tell you once a day when new jobs match.'],
];

const n = (x: number) => x.toLocaleString('en-US');

export default async function JobsHub() {
  const o = await load();
  const sectorCount = new Map(o.bySector.map((s) => [s.key, s.count]));
  const emirateCount = new Map(o.byEmirate.map((s) => [s.key, s.count]));
  const sectors = Object.entries(JOB_SECTORS).filter(([k]) => k !== 'other').sort((a, b) => (sectorCount.get(b[0]) ?? 0) - (sectorCount.get(a[0]) ?? 0));
  const stats: [string, number, LucideIcon][] = [
    ['Live jobs', o.totals.jobs, Briefcase],
    ['New today', o.totals.newToday, Sparkles],
    ['With visa', o.totals.withVisa, Plane],
    ['Verified employers', o.totals.verifiedEmployers, BadgeCheck],
  ];
  const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };

  return (
    <main className="min-h-screen bg-gray-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Jobs', path: '/jobs' }])) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(faqLd) }} />
      <Header />

      {/* Hero */}
      <section className="relative overflow-hidden bg-linear-to-br from-indigo-950 via-blue-800 to-sky-600 text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-30 [background-image:radial-gradient(circle_at_20%_20%,rgba(56,189,248,.6),transparent_35%),radial-gradient(circle_at_85%_30%,rgba(167,139,250,.55),transparent_35%),radial-gradient(circle_at_60%_100%,rgba(16,185,129,.45),transparent_40%)]" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(white_1px,transparent_1px),linear-gradient(90deg,white_1px,transparent_1px)] [background-size:40px_40px]" />
        <div className="relative max-w-7xl mx-auto grid gap-10 px-4 py-12 lg:grid-cols-[1.25fr_1fr] lg:py-16">
          <div>
            <nav aria-label="Breadcrumb" className="text-sm text-blue-100"><Link href="/" className="hover:underline">Home</Link> / Jobs</nav>
            <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-medium ring-1 ring-white/20">
              <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" /> {n(o.totals.jobs)} live jobs across the UAE
            </p>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl">Find your next job <span className="bg-linear-to-r from-sky-300 to-emerald-300 bg-clip-text text-transparent">in the UAE</span></h1>
            <p className="mt-3 max-w-xl text-lg text-blue-100">Apply free in one tap, check verified employers, and get help from AI with your CV and interviews.</p>

            <form action="/jobs#all-jobs" method="get" role="search" className="mt-7 flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-2xl sm:flex-row">
              <label className="flex flex-1 items-center gap-2 px-2">
                <Search className="h-5 w-5 shrink-0 text-gray-400" aria-hidden="true" />
                <span className="sr-only">Job title or keyword</span>
                <input name="q" placeholder="Job title or keyword, e.g. driver" className="min-w-0 flex-1 bg-transparent py-2.5 text-gray-900 placeholder:text-gray-400 focus:outline-hidden" />
              </label>
              <label className="flex items-center gap-2 border-t border-gray-100 px-2 sm:border-l sm:border-t-0">
                <MapPin className="h-5 w-5 shrink-0 text-gray-400" aria-hidden="true" />
                <span className="sr-only">Emirate</span>
                <select name="emirate" defaultValue="" className="bg-transparent py-2.5 text-gray-900 focus:outline-hidden">
                  <option value="">All emirates</option>
                  {EMIRATES.map((e) => <option key={e.slug} value={e.slug}>{e.name}</option>)}
                </select>
              </label>
              <button type="submit" className="rounded-xl bg-linear-to-r from-sky-500 to-indigo-600 px-6 py-3 font-semibold text-white shadow-md hover:opacity-95">Search jobs</button>
            </form>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-blue-200">Popular:</span>
              {POPULAR.map((p) => (
                <Link key={p} href={`/jobs?q=${encodeURIComponent(p)}#all-jobs`} className="rounded-full bg-white/10 px-3 py-1 text-white ring-1 ring-white/20 hover:bg-white/20">{p}</Link>
              ))}
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/sell/new?category=jobs" className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 font-semibold text-gray-900 shadow-md hover:bg-amber-300">
                <Send className="h-4 w-4" aria-hidden="true" /> Post a job free
              </Link>
              <Link href="/account/job-profile" className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-3 font-semibold text-white ring-1 ring-white/30 hover:bg-white/20">
                <UserRound className="h-4 w-4" aria-hidden="true" /> Create your job profile
              </Link>
            </div>
          </div>

          {/* Decorative preview of what job seekers get */}
          <div aria-hidden="true" className="relative hidden lg:block">
            <div className="absolute right-6 top-2 w-80 rotate-2 rounded-2xl bg-white p-5 text-gray-900 shadow-2xl">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-700"><Truck className="h-6 w-6" /></span>
                <div><p className="font-semibold">Delivery Driver</p><p className="text-sm text-gray-500">Dubai · AED 3,500 / month</p></div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5 text-xs font-semibold">
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">✓ Verified employer</span>
                <span className="rounded-full bg-sky-50 px-2 py-0.5 text-sky-700">Visa provided</span>
              </div>
              <div className="mt-4 rounded-xl bg-violet-50 p-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-violet-800"><Sparkles className="h-3.5 w-3.5" /> AI match</p>
                <div className="mt-2 h-2 rounded-full bg-violet-100"><div className="h-2 w-[82%] rounded-full bg-violet-600" /></div>
                <p className="mt-1 text-xs text-violet-800">82% match with your profile</p>
              </div>
            </div>
            <div className="absolute left-0 top-48 w-72 -rotate-3 rounded-2xl bg-white p-4 text-gray-900 shadow-2xl">
              <p className="flex items-center gap-2 text-sm font-semibold text-violet-800"><CalendarDays className="h-4 w-4" /> Interview invitation</p>
              <p className="mt-1 text-sm">Thu 3 Dec, 10:00 · Al Quoz</p>
              <div className="mt-3 flex gap-2"><span className="rounded-lg bg-violet-600 px-3 py-1 text-xs font-semibold text-white">Confirm</span><span className="rounded-lg bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700">Add to calendar</span></div>
            </div>
            <div className="absolute bottom-0 right-0 w-64 rotate-1 rounded-2xl bg-white p-4 text-gray-900 shadow-2xl">
              <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700"><Bell className="h-4 w-4" /> 3 new jobs match your alert</p>
              <p className="mt-1 text-xs text-gray-500">Accounting · Dubai</p>
            </div>
          </div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 pb-10">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map(([label, value, Icon]) => (
              <div key={label} className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur">
                <dt className="flex items-center gap-1.5 text-sm text-blue-100"><Icon className="h-4 w-4" aria-hidden="true" /> {label}</dt>
                <dd className="mt-1 text-3xl font-bold">{n(value)}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Quick filters */}
      <section className="max-w-7xl mx-auto px-4 pt-8" aria-labelledby="quick-heading">
        <h2 id="quick-heading" className="sr-only">Quick filters</h2>
        <ul className="flex flex-wrap gap-2">
          {QUICK.map(([q, label, Icon]) => (
            <li key={q}>
              <Link href={`/jobs?${q}#all-jobs`} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-800 shadow-xs ring-1 ring-gray-200 transition hover:-translate-y-0.5 hover:ring-sky-400">
                <Icon className="h-4 w-4 text-sky-600" aria-hidden="true" /> {label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Sectors */}
      <section className="max-w-7xl mx-auto px-4 pt-10" aria-labelledby="sectors-heading">
        <div className="flex items-end justify-between gap-4">
          <h2 id="sectors-heading" className="text-2xl font-bold text-gray-900">Browse by sector</h2>
          <Link href="/jobs/salaries" className="text-sm font-semibold text-sky-700 hover:underline">Salaries by sector</Link>
        </div>
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {sectors.map(([key, name]) => {
            const [Icon, tone] = SECTOR_STYLE[key] ?? [Briefcase, 'bg-gray-100 text-gray-700'];
            const count = sectorCount.get(key) ?? 0;
            return (
              <li key={key}>
                <Link href={`/jobs/${key}`} className="group flex h-full items-center gap-3 rounded-2xl bg-white p-4 shadow-xs ring-1 ring-gray-100 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-sky-200">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon className="h-5 w-5" aria-hidden="true" /></span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-gray-900 group-hover:text-sky-700">{name}</span>
                    <span className="text-sm text-gray-500">{count ? `${n(count)} job${count === 1 ? '' : 's'}` : 'Post the first job'}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Walk-in interviews */}
      {o.walkIns.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 pt-12" aria-labelledby="walkin-heading">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 id="walkin-heading" className="text-2xl font-bold text-gray-900">Walk-in interviews</h2>
              <p className="mt-1 text-sm text-gray-600">Go in person on the day. No booking needed.</p>
            </div>
            <Link href="/jobs?walkIn=true#all-jobs" className="text-sm font-semibold text-sky-700 hover:underline">See all {n(o.totals.walkIns)}</Link>
          </div>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {o.walkIns.map((l) => {
              const a = l.attributes ?? {};
              const day = typeof a.walkInDate === 'string' ? walkInDay(a.walkInDate) : '';
              const [wd, d, m] = day.split(' ');
              return (
                <li key={l.id}>
                  <Link href={`/listings/${l.id}`} className="flex h-full gap-4 rounded-2xl bg-white p-4 shadow-xs ring-1 ring-gray-100 transition hover:shadow-md hover:ring-violet-200">
                    <span className="flex w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-linear-to-b from-violet-600 to-indigo-600 py-2 text-white">
                      {day ? <><span className="text-xs uppercase opacity-80">{wd}</span><span className="text-2xl font-bold leading-none">{d}</span><span className="text-xs uppercase">{m}</span></> : <CalendarDays className="h-6 w-6" aria-hidden="true" />}
                    </span>
                    <span className="min-w-0">
                      <span className="line-clamp-2 font-semibold text-gray-900">{l.title}</span>
                      <span className="mt-1 block text-sm text-gray-600">{[a.company || l.user?.displayName, EMIRATES.find((e) => e.slug === l.emirate)?.name].filter(Boolean).join(' · ')}</span>
                      {(a.walkInTime || a.walkInPlace) && <span className="mt-1 flex items-center gap-1 text-xs text-violet-700"><Clock className="h-3.5 w-3.5" aria-hidden="true" /> {[a.walkInTime, a.walkInPlace].filter(Boolean).join(' · ')}</span>}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Emirates */}
      <section className="max-w-7xl mx-auto px-4 pt-12" aria-labelledby="emirates-heading">
        <h2 id="emirates-heading" className="text-2xl font-bold text-gray-900">Jobs by emirate</h2>
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {EMIRATES.map((e, i) => {
            const count = emirateCount.get(e.slug) ?? 0;
            const tones = ['from-sky-500 to-blue-600', 'from-emerald-500 to-teal-600', 'from-amber-500 to-orange-600', 'from-fuchsia-500 to-pink-600', 'from-indigo-500 to-violet-600', 'from-rose-500 to-red-600', 'from-cyan-500 to-sky-600'];
            return (
              <li key={e.slug}>
                <Link href={`/jobs/${e.slug}`} className={`flex h-full flex-col justify-between rounded-2xl bg-linear-to-br ${tones[i % tones.length]} p-4 text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg`}>
                  <MapPin className="h-5 w-5 opacity-80" aria-hidden="true" />
                  <span className="mt-6"><span className="block font-semibold">{e.name}</span><span className="text-sm text-white/85">{n(count)} job{count === 1 ? '' : 's'}</span></span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Verified employers */}
      <section className="max-w-7xl mx-auto px-4 pt-12" aria-labelledby="employers-heading">
        <div className="rounded-3xl bg-white p-6 shadow-xs ring-1 ring-gray-100 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="employers-heading" className="flex items-center gap-2 text-2xl font-bold text-gray-900"><BadgeCheck className="h-6 w-6 text-emerald-600" aria-hidden="true" /> Verified employers hiring now</h2>
              <p className="mt-1 text-sm text-gray-600">Suqly checked each company&apos;s UAE trade licence.</p>
            </div>
            <Link href="/companies" className="text-sm font-semibold text-sky-700 hover:underline">All companies</Link>
          </div>
          {o.employers.length ? (
            <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {o.employers.map((c) => (
                <li key={c.slug}>
                  <Link href={`/companies/${c.slug}`} className="flex items-center gap-3 rounded-xl p-3 ring-1 ring-gray-100 transition hover:bg-gray-50 hover:ring-emerald-200">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-emerald-500 to-teal-600 text-lg font-bold text-white">{c.companyName.slice(0, 1).toUpperCase()}</span>
                    <span className="min-w-0"><span className="block truncate font-semibold text-gray-900">{c.companyName}</span><span className="text-xs text-gray-500">{c.jobs} open job{c.jobs === 1 ? '' : 's'}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-emerald-50 p-5 ring-1 ring-emerald-100">
              <p className="text-sm text-emerald-900"><span className="font-semibold">Hiring?</span> Verify your trade licence to get the badge and your own company page.</p>
              <Link href="/account/employer" className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">Verify your company <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            </div>
          )}
        </div>
      </section>

      {/* All jobs */}
      <section id="all-jobs" className="scroll-mt-20 pt-12" aria-labelledby="all-heading">
        <div className="max-w-7xl mx-auto px-4">
          <h2 id="all-heading" className="text-2xl font-bold text-gray-900">All jobs</h2>
          <p className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Real employers never ask you to pay for a job, visa or training. <Link href="/safety#jobs" className="font-semibold underline">How to spot job scams</Link></span>
          </p>
        </div>
        <Suspense>
          <VerticalBrowser vertical="jobs" />
        </Suspense>
      </section>

      {/* Tools */}
      <section className="max-w-7xl mx-auto px-4 pt-6" aria-labelledby="tools-heading">
        <h2 id="tools-heading" className="text-2xl font-bold text-gray-900">Tools for your job search</h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {([
            ['/account/job-profile', 'AI help with your CV', 'Fill your profile from your CV, get CV tips, see how you match each job, and prepare for interviews.', Sparkles, 'from-violet-500 to-fuchsia-600'],
            ['/jobs/salaries', 'Salary guide', 'What employers on Suqly pay by sector and emirate, so you can check an offer.', Banknote, 'from-emerald-500 to-teal-600'],
            ['/jobs/guides#calculator', 'Gratuity calculator', 'Estimate your end-of-service gratuity, plus guides on visas, probation and notice.', Calculator, 'from-amber-500 to-orange-600'],
            ['/account/applications', 'Application tracker', 'See every job you applied for, interview invitations, notes and follow-up reminders.', FileText, 'from-sky-500 to-indigo-600'],
          ] as [string, string, string, LucideIcon, string][]).map(([href, title, text, Icon, tone]) => (
            <li key={href}>
              <Link href={href} className="group flex h-full flex-col rounded-2xl bg-white p-5 shadow-xs ring-1 ring-gray-100 transition hover:-translate-y-0.5 hover:shadow-md">
                <span className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-linear-to-br ${tone} text-white shadow-sm`}><Icon className="h-6 w-6" aria-hidden="true" /></span>
                <span className="mt-4 font-semibold text-gray-900 group-hover:text-sky-700">{title}</span>
                <span className="mt-1 text-sm text-gray-600">{text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* How it works */}
      <section className="max-w-7xl mx-auto px-4 pt-12" aria-labelledby="how-heading">
        <h2 id="how-heading" className="text-2xl font-bold text-gray-900">How it works</h2>
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          {([
            ['For job seekers', 'from-sky-600 to-indigo-700', [
              [UserRound, 'Create your job profile', 'Add your CV once. AI can fill the details for you.'],
              [Send, 'Apply in one tap', 'Answer the employer’s questions and add a short note.'],
              [CalendarDays, 'Get interview invitations', 'Confirm, add to your calendar, and track every application.'],
            ], '/account/job-profile', 'Create your profile'],
            ['For employers', 'from-emerald-600 to-teal-700', [
              [Send, 'Post a job free', 'AI can write the ad in English and Arabic from a few words.'],
              [Users, 'Screen applicants', 'Screening questions, private notes and an AI best-fit suggestion.'],
              [Building2, 'Interview and hire', 'Send invitations, move people through stages, and reply to everyone politely.'],
            ], '/sell/new?category=jobs', 'Post a job'],
          ] as [string, string, [LucideIcon, string, string][], string, string][]).map(([title, tone, steps, href, cta]) => (
            <div key={title} className={`rounded-3xl bg-linear-to-br ${tone} p-6 text-white shadow-md sm:p-8`}>
              <h3 className="text-xl font-bold">{title}</h3>
              <ol className="mt-5 space-y-4">
                {steps.map(([Icon, head, text], i) => (
                  <li key={head} className="flex gap-4">
                    <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                      <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-white text-xs font-bold text-gray-900">{i + 1}</span>
                    </span>
                    <span><span className="block font-semibold">{head}</span><span className="text-sm text-white/85">{text}</span></span>
                  </li>
                ))}
              </ol>
              <Link href={href} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 font-semibold text-gray-900 hover:bg-gray-100">{cta} <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-3xl mx-auto px-4 py-12" aria-labelledby="faq-heading">
        <h2 id="faq-heading" className="flex items-center gap-2 text-2xl font-bold text-gray-900"><BookOpen className="h-6 w-6 text-sky-600" aria-hidden="true" /> Questions</h2>
        <div className="mt-5 divide-y divide-gray-100 overflow-hidden rounded-2xl bg-white ring-1 ring-gray-100">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-gray-900">
                {q}
                <span className="text-sky-600 transition group-open:rotate-45" aria-hidden="true">+</span>
              </summary>
              <p className="mt-2 text-gray-700">{a}</p>
            </details>
          ))}
        </div>
      </section>
      <Footer />
    </main>
  );
}
