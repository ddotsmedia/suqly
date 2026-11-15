import Link from 'next/link';
import { Camera, Handshake, MessageCircle } from 'lucide-react';

const STEPS = [
  {
    icon: Camera,
    title: 'Post your ad',
    text: 'Add photos, a price and your area. Your listing goes live after a quick check.',
    color: 'from-pink-500 to-rose-500',
  },
  {
    icon: MessageCircle,
    title: 'Chat in the app',
    text: 'Buyers message you about the item. No need to share your number.',
    color: 'from-blue-500 to-indigo-500',
  },
  {
    icon: Handshake,
    title: 'Meet and deal',
    text: 'Meet in a public place, check the item, then pay. Suqly never holds your money.',
    color: 'from-emerald-500 to-teal-500',
  },
];

export default function HomeHowItWorks() {
  return (
    <section className="bg-gray-900 text-white" aria-labelledby="how-heading">
      <div className="max-w-7xl mx-auto px-4 py-16">
        <h2 id="how-heading" className="text-3xl font-bold">How Suqly works</h2>
        <p className="mt-1 text-gray-400">Three steps from listing to deal</p>
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <li key={step.title} className="relative rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
                <span className="absolute right-5 top-4 text-5xl font-black text-white/10" aria-hidden="true">{i + 1}</span>
                <span className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${step.color}`}>
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-gray-300">{step.text}</p>
              </li>
            );
          })}
        </ol>
        <p className="mt-8 text-sm text-gray-400">
          New to buying second-hand? Read our <Link href="/safety" className="font-semibold text-white underline">safety tips</Link>.
        </p>
      </div>
    </section>
  );
}
