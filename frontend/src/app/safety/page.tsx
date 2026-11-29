import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { keywordsFor } from '@/lib/seo';
import { PAGE_KEYWORDS } from '@/lib/seo-keywords';

export const metadata = {
  alternates: { canonical: '/safety' },
  title: 'Safety centre: avoid scams, meet safely',
  keywords: keywordsFor(...PAGE_KEYWORDS['/safety']),
  description: 'Spot common classifieds scams in the UAE, meet and pay safely, and report a problem on Suqly or to the police.',
};

const TIPS = [
  {
    title: 'Never share your one-time code',
    text: 'Suqly will ask for your sign-in code only when you sign in. Do not share it with anyone, including people who say they are from Suqly.',
  },
  {
    title: 'Meet in a public place',
    text: 'When you meet to exchange an item, choose a busy, well-lit place and consider bringing someone with you.',
  },
  {
    title: 'Check before you pay',
    text: 'Look at the item in person, or ask for clear photos and details, before you send any money.',
  },
  {
    title: 'Be careful with advance payments',
    text: 'Do not pay deposits or shipping fees for items you have not seen. Requests to pay outside a secure method are a common warning sign.',
  },
  {
    title: 'Trust your instincts',
    text: 'If a price seems too good to be true, or a seller pushes you to decide quickly, slow down or walk away.',
  },
  {
    title: 'Protect your personal details',
    text: 'Share only what you need to complete a sale. Avoid posting your home address, bank details or ID numbers in listings or messages.',
  },
];

// Patterns seen on classifieds sites in the UAE and elsewhere. Kept general on purpose.
const JOB_FLAGS = [
  'asks you to pay a fee to get the job, a visa, training or a medical test',
  'asks you to open a bank account in your name as part of hiring',
  'asks for your bank account or card details',
  'asks you to receive money in your account or pass it on to other accounts',
  'only talks to you on WhatsApp or another messaging app and will not give an official address or phone number',
];

const SCAMS = [
  {
    title: 'Deposit before viewing',
    text: 'A seller or landlord asks for a deposit, "booking fee" or advance rent before you have seen the item or flat. Never pay for something you have not seen.',
  },
  {
    title: 'Courier or "delivery fee" links',
    text: 'A buyer says they will send a courier and asks you to pay a fee, or sends a link to "receive the money". These links steal card details. Suqly never sends payment links.',
  },
  {
    title: 'Fake payment screenshots',
    text: 'The buyer shows a bank-transfer screenshot and wants the item now. Wait until the money is in your own account before handing anything over.',
  },
  {
    title: 'Overpayment and refunds',
    text: 'Someone pays more than the price "by mistake" and asks you to send the difference back. The first payment is later reversed.',
  },
  {
    title: 'Asking for your code or card',
    text: 'Nobody needs your one-time code, card PIN, CVV or Emirates ID to buy from you. Anyone asking for them, including people who say they are from Suqly or a bank, is a scammer.',
  },
  {
    title: 'Moving to another app straight away',
    text: 'Scammers push you to WhatsApp or email quickly so there is no record on Suqly. Keep the chat on Suqly until you have met.',
  },
  {
    title: 'Job offers that ask for money',
    text: 'Real employers do not charge for visas, training or "processing". Do not pay to get a job.',
  },
  {
    title: 'Too cheap to be true',
    text: 'New phones, cars or flats far below the usual price, often with a story about leaving the country. Check the typical price before you get excited.',
  },
];

const MEETING = [
  'Meet in daylight in a busy public place: a mall, a café or a petrol station with cameras.',
  'Bring a friend, and tell someone where you are going.',
  'Test the item before paying: switch phones and laptops on, check IMEI and serial numbers, and test-drive cars.',
  'For cars, check the registration (Mulkiya) and do the transfer together at a registration centre.',
  'For flats, view in person, check the title deed or the landlord\'s ID, and pay rent through a proper tenancy contract.',
  'Pay by bank transfer you can trace, or cash on the spot. Avoid gift cards, crypto and money-transfer services.',
];

export default function SafetyPage() {
  return (
    <main className="min-h-screen bg-white">
      <Header />

      <section className="bg-linear-to-br from-blue-50 to-purple-50 py-16 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">Safety centre</h1>
          <p className="text-lg text-gray-700">How to spot scams, meet safely, and what to do if something goes wrong.</p>
          <nav className="mt-6 flex flex-wrap justify-center gap-2 text-sm font-semibold" aria-label="On this page">
            {[['#tips', 'Basics'], ['#scams', 'Common scams'], ['#meeting', 'Meeting and paying'], ['#help', 'If something goes wrong']].map(([href, label]) => (
              <a key={href} href={href} className="rounded-full bg-white px-4 py-2 text-blue-700 shadow-xs ring-1 ring-blue-100 hover:bg-blue-50">{label}</a>
            ))}
          </nav>
        </div>
      </section>

      <section id="tips" className="scroll-mt-20 py-14 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">The basics</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {TIPS.map((tip) => (
              <div key={tip.title} className="p-6 rounded-xl border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{tip.title}</h3>
                <p className="text-gray-600">{tip.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="scams" className="scroll-mt-20 bg-amber-50/60 py-14 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Common scams to watch for</h2>
          <p className="text-gray-700 mb-6">If a chat matches one of these, stop, and report the person from the chat.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {SCAMS.map((scam) => (
              <div key={scam.title} className="rounded-xl bg-white p-5 ring-1 ring-amber-200">
                <h3 className="font-semibold text-gray-900 mb-2">{scam.title}</h3>
                <p className="text-sm text-gray-600">{scam.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="jobs" className="scroll-mt-20 py-14 px-4">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Job offers: five warning signs</h2>
          <p className="text-gray-700 mb-6">The UAE Ministry of Human Resources and Emiratisation (MoHRE) says to stop and check the employer if a recruiter:</p>
          <ol className="list-decimal space-y-2 pl-5 text-gray-700">
            {JOB_FLAGS.map((f) => <li key={f}>{f}</li>)}
          </ol>
          <div className="mt-6 rounded-xl bg-sky-50 p-5 text-sm text-sky-900 ring-1 ring-sky-100">
            <p className="font-semibold">How to check a job offer</p>
            <p className="mt-1">Real offers issued through MoHRE have a serial number and barcode. Check them on the MoHRE website or the MOHRE UAE app, or call MoHRE on <a href="tel:600590000" className="font-semibold underline">600 590000</a>. On Suqly, report the ad or the chat.</p>
          </div>
        </div>
      </section>

      <section id="meeting" className="scroll-mt-20 py-14 px-4">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Meeting and paying safely</h2>
          <ul className="space-y-3">
            {MEETING.map((m) => (
              <li key={m} className="flex gap-3 text-gray-700"><span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-blue-600" aria-hidden="true" />{m}</li>
            ))}
          </ul>
        </div>
      </section>

      <section id="help" className="scroll-mt-20 bg-gray-50 py-14 px-4">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">If something goes wrong</h2>
          <ol className="space-y-4 text-gray-700">
            <li><b className="text-gray-900">Stop paying and stop sharing details.</b> If you shared card details, call your bank straight away to block the card.</li>
            <li><b className="text-gray-900">Report the person on Suqly.</b> Open the chat and choose <i>Report</i>. Our team reviews every report. Use <i>Report ad</i> on an ad that is fake or not allowed.</li>
            <li><b className="text-gray-900">Block them.</b> In the chat, choose <i>Block</i> and they can no longer message you.</li>
            <li>
              <b className="text-gray-900">Report the crime to the police.</b> Online fraud can be reported on the{' '}
              <a href="https://ecrimehub.gov.ae/" target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-600 hover:underline">UAE eCrime platform</a>{' '}
              (sign in with UAE Pass). In Abu Dhabi you can also use the police Aman service. In an emergency, call <b>999</b>.
            </li>
          </ol>
        </div>
      </section>

      <section className="py-12 px-4 text-center">
        <p className="text-gray-600 mb-4">Have a question about using Suqly?</p>
        <div className="flex flex-wrap justify-center gap-6">
          <Link href="/faq" className="text-blue-600 font-semibold hover:text-blue-700">Read the FAQ →</Link>
          <Link href="/help" className="text-blue-600 font-semibold hover:text-blue-700">Visit the help center →</Link>
          <Link href="/prohibited-items" className="text-blue-600 font-semibold hover:text-blue-700">What you can&apos;t sell →</Link>
        </div>
      </section>

      <Footer />
    </main>
  );
}
