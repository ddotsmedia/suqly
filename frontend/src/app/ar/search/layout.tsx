import type { Metadata } from 'next';
import { absoluteUrl } from '@/lib/site';

export const metadata: Metadata = {
  title: { absolute: 'ابحث في الإعلانات | سوقلي' },
  description: 'ابحث في إعلانات السيارات والعقارات والوظائف والخدمات والسلع المستعملة في جميع الإمارات.',
  alternates: { canonical: absoluteUrl('/ar/search') },
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
