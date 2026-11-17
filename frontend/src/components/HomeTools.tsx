import Link from 'next/link';
import { ArrowRight, Camera, Megaphone, Scale, type LucideIcon } from 'lucide-react';

const TOOLS: { href: string; title: string; description: string; icon: LucideIcon; color: string }[] = [
  {
    href: '/search/visual',
    title: 'Visual search',
    description: 'Upload a photo to find similar items on Suqly.',
    icon: Camera,
    color: 'from-violet-500 to-fuchsia-500',
  },
  {
    href: '/price-guide',
    title: 'Price guide',
    description: 'See typical prices for cars, rents and homes before you buy or sell.',
    icon: Scale,
    color: 'from-rose-500 to-orange-500',
  },
  {
    href: '/sell/new',
    title: 'Sell for free',
    description: 'Post as many ads as you like. Selling on Suqly is completely free.',
    icon: Megaphone,
    color: 'from-amber-500 to-yellow-500',
  },
];

export default function HomeTools() {
  return (
    <section className="max-w-7xl mx-auto px-4 py-14" aria-labelledby="tools-heading">
      <h2 id="tools-heading" className="text-3xl font-bold text-gray-900">More ways to use Suqly</h2>
      <p className="mt-1 mb-8 text-gray-600">Tools to search, buy and sell</p>

      <ul className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          return (
            <li key={tool.href}>
              <Link
                href={tool.href}
                className="group flex h-full items-start gap-4 rounded-2xl bg-white p-6 shadow-xs ring-1 ring-gray-100 transition hover:-translate-y-1 hover:shadow-lg"
              >
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br ${tool.color} text-white shadow-sm`}>
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <span>
                  <span className="flex items-center gap-1 text-lg font-semibold text-gray-900 group-hover:text-blue-700">
                    {tool.title} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                  <span className="mt-1 block text-sm text-gray-600">{tool.description}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
