import type { Metadata } from 'next';
import { absoluteUrl } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Rent or buy in Dubai? Free calculator',
  description: 'Compare renting with buying a home in the UAE: deposit, DLD and agent fees, mortgage, service charges and price growth over the years you plan to stay.',
  alternates: { canonical: absoluteUrl('/tools/rent-vs-buy') },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
