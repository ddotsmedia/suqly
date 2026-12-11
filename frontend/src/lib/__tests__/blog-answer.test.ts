import { ARTICLES, directAnswer } from '@/lib/blog';

describe('blog quick answers', () => {
  it('gives every article a question heading and a 15-80 word direct answer', () => {
    for (const a of ARTICLES) {
      expect(a.question.endsWith('?')).toBe(true);
      const words = directAnswer(a).split(/\s+/).filter(Boolean).length;
      expect(words).toBeGreaterThanOrEqual(15);
      expect(words).toBeLessThanOrEqual(80);
    }
  });
});
