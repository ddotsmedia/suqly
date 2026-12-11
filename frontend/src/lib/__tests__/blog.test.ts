import fs from 'fs';
import path from 'path';
import { ARTICLES, articleLinks, parseInline, readingMinutes, relatedArticles } from '@/lib/blog';

const APP = path.join(__dirname, '..', '..', 'app');

// True when an internal path maps onto a page in the app directory (dynamic segments allowed).
function routeExistsIn(root: string, href: string): boolean {
  const segments = href.split(/[?#]/)[0].split('/').filter(Boolean);
  let dir = root;
  for (const seg of segments) {
    const entries = fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory());
    const next = entries.find((e) => e.name === seg) ?? entries.find((e) => /^\[[^.]+\]$/.test(e.name));
    if (!next) return false;
    dir = path.join(dir, next.name);
  }
  return fs.existsSync(path.join(dir, 'page.tsx'));
}
// Route groups (app/(en), app/(ar)) are root layouts; they do not appear in the URL.
function routeExists(href: string): boolean {
  return ['(en)', '(ar)'].some((group) => routeExistsIn(path.join(APP, group), href));
}

describe('blog', () => {
  it('has unique, URL-safe slugs and complete metadata', () => {
    const slugs = ARTICLES.map((a) => a.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const a of ARTICLES) {
      expect(a.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(a.title.length).toBeLessThanOrEqual(70);
      expect(a.description.length).toBeGreaterThan(40);
      expect(a.description.length).toBeLessThanOrEqual(160);
      expect(a.published).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(readingMinutes(a)).toBeGreaterThanOrEqual(2);
    }
  });

  it('links only to pages that exist', () => {
    const broken = ARTICLES.flatMap((a) => articleLinks(a).filter((h) => !h.startsWith('/blog/') && !routeExists(h)).map((h) => `${a.slug} -> ${h}`));
    expect(broken).toEqual([]);
    const slugs = new Set(ARTICLES.map((a) => a.slug));
    const badPosts = ARTICLES.flatMap((a) => articleLinks(a).filter((h) => h.startsWith('/blog/') && !slugs.has(h.slice(6))));
    expect(badPosts).toEqual([]);
  });

  it('parses inline links and ignores external ones', () => {
    expect(parseInline('See [guide](/price-guide) now')).toEqual([{ text: 'See ' }, { text: 'guide', href: '/price-guide' }, { text: ' now' }]);
    expect(parseInline('[x](https://evil.example)')).toEqual([{ text: '[x](https://evil.example)' }]);
    expect(parseInline('[x](//evil.example)')).toEqual([{ text: '[x](//evil.example)' }]);
  });

  it('suggests related articles from the same topic first', () => {
    const a = ARTICLES.find((x) => x.topic === 'Selling')!;
    const related = relatedArticles(a);
    expect(related).toHaveLength(3);
    expect(related.map((r) => r.slug)).not.toContain(a.slug);
    expect(related[0].topic).toBe('Selling');
  });
});
