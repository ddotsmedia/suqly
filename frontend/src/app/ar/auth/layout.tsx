import type { Metadata } from 'next';
import { absoluteUrl } from '@/lib/site';

export const metadata: Metadata = {
  title: { absolute: 'تسجيل الدخول | سوقلي' },
  alternates: { canonical: absoluteUrl('/ar/auth') },
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
