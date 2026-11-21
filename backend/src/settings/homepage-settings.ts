// Homepage content staff can change from the admin panel. Every field is checked and trimmed;
// anything missing falls back to the defaults below, which match the built-in homepage.
export const HOMEPAGE_SECTIONS = ['categories', 'fresh', 'featured', 'howItWorks', 'emirates', 'browseByType', 'recentlyViewed', 'tools', 'sellCta'] as const;
export type HomepageSection = (typeof HOMEPAGE_SECTIONS)[number];
export const BANNER_TONES = ['info', 'promo', 'warning'] as const;

export interface HomepageSettings {
  banner: { enabled: boolean; text: string; linkText: string; href: string; tone: (typeof BANNER_TONES)[number] };
  hero: { title: string; highlight: string; subtitle: string; popular: string[] };
  sections: Record<HomepageSection, boolean>;
}

export const HOMEPAGE_DEFAULTS: HomepageSettings = {
  banner: { enabled: false, text: '', linkText: '', href: '', tone: 'info' },
  hero: {
    title: 'Buy and sell anything',
    highlight: 'near you in the UAE',
    subtitle: 'Phones, furniture, cars, property and more from people in your area. Chat with the seller, meet, and close the deal.',
    popular: ['iPhone', 'Sofa', 'Bicycle', 'PlayStation', 'Dining table', 'Laptop'],
  },
  sections: Object.fromEntries(HOMEPAGE_SECTIONS.map((s) => [s, true])) as Record<HomepageSection, boolean>,
};

const str = (v: unknown, max: number, fallback: string) =>
  // eslint-disable-next-line no-control-regex -- strip control characters from admin text
  typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : fallback;

// Links must stay on Suqly (a path) or be https, never javascript: or data:.
export function safeHref(v: unknown): string {
  const s = typeof v === 'string' ? v.trim() : '';
  if (/^\/(?!\/)[\w\-./?=&%#+~]*$/.test(s)) return s.slice(0, 300);
  if (/^https:\/\/[\w.-]+(\/[\w\-./?=&%#+~]*)?$/i.test(s)) return s.slice(0, 300);
  return '';
}

export function cleanHomepage(input: unknown): HomepageSettings {
  const i = (input && typeof input === 'object' ? input : {}) as Partial<Record<keyof HomepageSettings, Record<string, unknown>>>;
  const b = i.banner ?? {};
  const h = i.hero ?? {};
  const s = i.sections ?? {};
  const d = HOMEPAGE_DEFAULTS;
  const href = safeHref(b.href);
  const banner = {
    enabled: b.enabled === true,
    text: str(b.text, 160, ''),
    linkText: str(b.linkText, 40, ''),
    href,
    tone: (BANNER_TONES as readonly string[]).includes(String(b.tone)) ? (b.tone as HomepageSettings['banner']['tone']) : 'info',
  };
  if (!banner.text) banner.enabled = false;
  const popular = Array.isArray(h.popular)
    ? h.popular.map((p) => str(p, 30, '')).filter(Boolean).slice(0, 8)
    : d.hero.popular;
  return {
    banner,
    hero: {
      title: str(h.title, 60, d.hero.title) || d.hero.title,
      highlight: str(h.highlight, 60, d.hero.highlight),
      subtitle: str(h.subtitle, 200, d.hero.subtitle) || d.hero.subtitle,
      popular: popular.length ? popular : d.hero.popular,
    },
    sections: Object.fromEntries(HOMEPAGE_SECTIONS.map((k) => [k, s[k] === undefined ? true : s[k] === true])) as Record<HomepageSection, boolean>,
  };
}
