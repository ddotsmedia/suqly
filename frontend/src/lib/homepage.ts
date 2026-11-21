import { API_URL } from '@/lib/site';

export const HOMEPAGE_SECTIONS = {
  categories: 'Categories',
  fresh: 'Fresh listings',
  featured: 'Featured ads',
  howItWorks: 'How it works',
  emirates: 'Emirates',
  browseByType: 'Browse by type',
  recentlyViewed: 'Recently viewed',
  tools: 'Tools',
  sellCta: '"Sell for free" banner',
} as const;
export type SectionKey = keyof typeof HOMEPAGE_SECTIONS;

export interface HomepageSettings {
  banner: { enabled: boolean; text: string; linkText: string; href: string; tone: 'info' | 'promo' | 'warning' };
  hero: { title: string; highlight: string; subtitle: string; popular: string[] };
  sections: Record<SectionKey, boolean>;
}

// Server-side read for the homepage; on any failure the page shows its built-in defaults.
export async function fetchHomepageSettings(): Promise<HomepageSettings | null> {
  try {
    const res = await fetch(`${API_URL}/settings/homepage`, { next: { revalidate: 60 } });
    if (!res.ok) return null;
    return (await res.json())?.data ?? null;
  } catch {
    return null;
  }
}
