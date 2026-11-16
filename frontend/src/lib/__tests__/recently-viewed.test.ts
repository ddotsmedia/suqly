import { addRecent, clearRecent, readRecent, RECENT_MAX } from '@/lib/recent';

function memory() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
}
const l = (id: number) => ({ id, title: `Item ${id}`, price: 100, images: [{ fullUrl: `f${id}.jpg` }, { fullUrl: 'x.jpg' }] });

describe('recently viewed', () => {
  it('puts the latest first, without duplicates', () => {
    const s = memory();
    addRecent(l(1), s); addRecent(l(2), s); addRecent(l(1), s);
    expect(readRecent(s).map((x) => x.id)).toEqual([1, 2]);
  });
  it('keeps only one small image per listing and caps the list', () => {
    const s = memory();
    for (let i = 0; i < RECENT_MAX + 5; i++) addRecent(l(i), s);
    const list = readRecent(s);
    expect(list).toHaveLength(RECENT_MAX);
    expect(list[0].images).toEqual([{ thumbnailUrl: `f${RECENT_MAX + 4}.jpg` }]);
  });
  it('survives corrupt or blocked storage', () => {
    expect(readRecent({ getItem: () => '{not json' })).toEqual([]);
    expect(readRecent({ getItem: () => '[{"id":"x"}]' })).toEqual([]);
    expect(readRecent(null)).toEqual([]);
    const throwing = { getItem: () => null, setItem: () => { throw new Error('quota'); } };
    expect(() => addRecent(l(1), throwing)).not.toThrow();
  });
  it('clears', () => {
    const s = memory();
    addRecent(l(1), s); clearRecent(s);
    expect(readRecent(s)).toEqual([]);
  });
});
