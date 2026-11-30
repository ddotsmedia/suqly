import type { Metadata } from 'next';
import Link from 'next/link';
import { MailX } from 'lucide-react';
import StaticPage from '@/components/StaticPage';

export const metadata: Metadata = {
  title: 'Unsubscribe',
  robots: { index: false, follow: true },
};

export default function UnsubscribePage() {
  return (
    <StaticPage title="Unsubscribe" subtitle="Choose which emails you get from Suqly." icon={MailX} gradient="from-slate-900 via-slate-700 to-slate-500">
      <p>
        To stop receiving emails from Suqly, use the unsubscribe link at the bottom of the email you received.
      </p>
      <p>
        If you cannot find that link, <Link href="/contact" className="text-blue-600 underline">contact us</Link> and
        we will remove your address from our mailing lists.
      </p>
    </StaticPage>
  );
}
