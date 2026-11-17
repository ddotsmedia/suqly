import { redirect } from 'next/navigation';

// Selling on Suqly is free for now, so there are no seller plans to show.
export default function PricingPage() {
  redirect('/sell');
}
