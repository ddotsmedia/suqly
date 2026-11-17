import { redirect } from 'next/navigation';

// Selling on Suqly is free for now, so there are no subscriptions to buy.
export default function SubscriptionsPage() {
  redirect('/sell');
}
