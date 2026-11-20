import type { Metadata } from 'next';
import { absoluteUrl } from '@/lib/site';

export const metadata: Metadata = {
  title: "What's my car worth? Free UAE car value check",
  description: 'Find a fair asking price for your car in the UAE from similar ads on Suqly: choose make, model, year and mileage.',
  alternates: { canonical: absoluteUrl('/tools/car-value') },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
