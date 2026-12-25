import type { Metadata } from 'next';
import { Scale } from 'lucide-react';
import StaticPage from '@/components/StaticPage';
import { keywordsFor } from '@/lib/seo';
import { PAGE_KEYWORDS } from '@/lib/seo-keywords';

export const metadata: Metadata = {
  title: 'Terms of Use',
  keywords: keywordsFor(...PAGE_KEYWORDS['/terms']),
  robots: { index: false, follow: true },
};

export default function TermsPage() {
  return (
    <StaticPage title="Terms of Use" subtitle="The rules for using Suqly, including the trade licence rule for business sellers." icon={Scale} gradient="from-slate-900 via-slate-700 to-blue-700">
      <section id="trade-licence" className="scroll-mt-24 rounded-2xl border-2 border-amber-300 bg-amber-50 p-5 text-gray-800">
        <h2 className="text-xl font-bold text-gray-900">Commercial sellers: trade licence required</h2>
        <p className="mt-2">When you register or post an ad, you choose how you use Suqly:</p>
        <ul className="mt-2 list-disc space-y-1 ps-6">
          <li><b>Individual</b>: you sell your own personal or used items. No trade licence is needed.</li>
          <li><b>Business</b>: you sell goods or services as a trade, for example a shop, showroom, car dealer, real estate agent or broker, reseller of new stock, or any company. You must upload a valid UAE trade licence before posting ads.</li>
          <li><b>Employer</b>: you hire staff. Anyone may post job ads. Employers may upload a trade licence to get a &ldquo;Verified employer&rdquo; badge.</li>
        </ul>
        <h3 className="mt-4 font-semibold text-gray-900">Rules for Business sellers</h3>
        <ul className="mt-2 list-disc space-y-1 ps-6">
          <li>Upload a clear copy of a valid UAE trade licence (PDF, JPG or PNG) at Account &rarr; Business &amp; trade licence. The company name and licence number must match the licence.</li>
          <li>You can post once the licence is uploaded. Suqly staff then check it, usually within one working day.</li>
          <li>If the licence is not approved, has expired or is not yours, your ads are paused and you cannot post as a business until you upload a valid licence.</li>
          <li>Keep your licence up to date. Upload the new copy when it is renewed or changes.</li>
          <li>Only Suqly staff can see your licence copy. We use it only to check that you are a registered business.</li>
        </ul>
        <h3 className="mt-4 font-semibold text-gray-900">Choosing the right type</h3>
        <p className="mt-2">If you sell goods or services as a trade, you must choose Business, even if you post only a few ads. Choosing Individual to avoid the trade licence rule is not allowed: Suqly may ask for a licence, pause or remove ads, or suspend the account.</p>
      </section>
      <p className="mt-6">The full terms of use are being finalised and will be published here.</p>
    </StaticPage>
  );
}
