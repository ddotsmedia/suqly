import type { ReactNode } from 'react';
import Link from 'next/link';
import { FileText, LifeBuoy, MessageCircle, ShieldCheck, type LucideIcon } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PageHero from '@/components/PageHero';

// Information and policy pages: colourful header, readable content card, help links on the side.
export default function StaticPage({
  title,
  subtitle,
  icon = FileText,
  gradient,
  children,
}: {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  gradient?: string;
  children: ReactNode;
}) {
  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <PageHero title={title} subtitle={subtitle} icon={icon} gradient={gradient} crumbs={[{ name: 'Home', href: '/' }, { name: title }]} />
      <div className="max-w-6xl mx-auto grid gap-6 px-4 py-10 lg:grid-cols-[1fr_18rem]">
        <article className="rounded-3xl bg-white p-6 shadow-xs ring-1 ring-gray-100 sm:p-10">
          <div className="space-y-4 text-gray-700 leading-relaxed [&_a]:font-semibold [&_a]:text-blue-700 [&_a:hover]:underline [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-gray-900 [&_h3]:mt-6 [&_h3]:font-semibold [&_h3]:text-gray-900 [&_li]:ml-5 [&_ol]:list-decimal [&_ul]:list-disc [&_ul]:space-y-1">
            {children}
          </div>
        </article>
        <aside className="space-y-4">
          {([
            ['/help', 'Help centre', 'Answers to common questions.', LifeBuoy, 'from-sky-500 to-indigo-600'],
            ['/safety', 'Safety centre', 'Buy, sell and meet safely.', ShieldCheck, 'from-emerald-500 to-teal-600'],
            ['/contact', 'Contact us', 'We usually reply within a day.', MessageCircle, 'from-amber-500 to-orange-600'],
          ] as [string, string, string, LucideIcon, string][]).map(([href, name, text, Icon, tone]) => (
            <Link key={href} href={href} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-xs ring-1 ring-gray-100 transition hover:-translate-y-0.5 hover:shadow-md">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-linear-to-br ${tone} text-white`}><Icon className="h-5 w-5" aria-hidden="true" /></span>
              <span><span className="block font-semibold text-gray-900">{name}</span><span className="text-sm text-gray-500">{text}</span></span>
            </Link>
          ))}
        </aside>
      </div>
      <Footer />
    </main>
  );
}
