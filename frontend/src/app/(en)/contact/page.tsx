import type { Metadata } from 'next';
import { MessageCircle } from 'lucide-react';
import StaticPage from '@/components/StaticPage';
import { absoluteUrl, SUPPORT_WHATSAPP, supportWhatsAppUrl } from '@/lib/site';
import { keywordsFor } from '@/lib/seo';
import { PAGE_KEYWORDS } from '@/lib/seo-keywords';

export const metadata: Metadata = {
  title: 'Contact Suqly support',
  keywords: keywordsFor(...PAGE_KEYWORDS['/contact']),
  description: `Contact Suqly support on WhatsApp at ${SUPPORT_WHATSAPP.display} for help with your account, listings or a safety concern.`,
  alternates: { canonical: absoluteUrl('/contact') },
};

export default function ContactPage() {
  return (
    <StaticPage title="Contact Suqly support" subtitle="We usually reply within one working day." icon={MessageCircle} gradient="from-amber-700 via-orange-600 to-rose-500">
      <p>
        Message our support team on WhatsApp for help with your account, a listing, or a safety concern.
      </p>

      <div className="not-prose my-6 rounded-xl border border-green-200 bg-green-50 p-5">
        <p className="text-sm text-green-900">WhatsApp</p>
        <p className="text-2xl font-bold text-gray-900">{SUPPORT_WHATSAPP.display}</p>
        <a
          href={supportWhatsAppUrl('Hello Suqly support, I need help with:')}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-block rounded-lg bg-green-600 px-5 py-2.5 font-semibold text-white hover:bg-green-700"
        >
          Chat with support on WhatsApp
        </a>
      </div>

      <p>
        To ask about an item, use <strong>Chat with seller</strong> on the listing. Suqly support cannot negotiate
        or arrange deals for sellers.
      </p>
      <p>
        To report a listing or a user, use <strong>Report listing</strong> on the listing page so our moderators get
        the details. Never share passwords or one-time codes with anyone, including people claiming to be Suqly
        support.
      </p>
      <p>
        You may also find an answer in our <a className="text-blue-600 underline" href="/help">Help</a> and{' '}
        <a className="text-blue-600 underline" href="/faq">FAQ</a> pages, or read our{' '}
        <a className="text-blue-600 underline" href="/safety">safety tips</a>.
      </p>
    </StaticPage>
  );
}
