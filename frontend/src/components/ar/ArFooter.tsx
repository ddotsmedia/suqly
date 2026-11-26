import Link from 'next/link';
import { AR, AR_EMIRATES } from '@/i18n/ar';

export default function ArFooter() {
  const links = [['/ar/auth', AR.signIn], ['/help', AR.footerLinks.help], ['/safety', AR.footerLinks.safety], ['/terms', AR.footerLinks.terms], ['/privacy', AR.footerLinks.privacy], ['/contact', AR.footerLinks.contact]];
  return (
    <footer className="mt-12 bg-gray-900 px-4 py-10 text-gray-300">
      <div className="mx-auto grid max-w-7xl gap-8 sm:grid-cols-3">
        <div>
          <p className="text-xl font-bold text-white">{AR.siteName}</p>
          <p className="mt-2 text-sm">{AR.footerAbout}</p>
        </div>
        <nav aria-label={AR.emirates}>
          <p className="font-semibold text-white">{AR.emirates}</p>
          <ul className="mt-2 grid grid-cols-2 gap-1 text-sm">
            {Object.entries(AR_EMIRATES).map(([slug, name]) => (
              <li key={slug}><Link href={`/ar/emirates/${slug}`} className="hover:text-white">{name}</Link></li>
            ))}
          </ul>
        </nav>
        <nav aria-label="روابط">
          <ul className="space-y-1 text-sm">
            {links.map(([href, label]) => <li key={href}><Link href={href} className="hover:text-white">{label}</Link></li>)}
          </ul>
        </nav>
      </div>
      <p className="mx-auto mt-8 max-w-7xl text-xs text-gray-400">{AR.rights(new Date().getFullYear())}</p>
    </footer>
  );
}
