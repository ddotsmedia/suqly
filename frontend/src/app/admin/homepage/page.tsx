'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ExternalLink, Save } from 'lucide-react';
import { adminFetch } from '@/lib/admin/api';
import { SITE_URL } from '@/lib/site';
import { HOMEPAGE_SECTIONS, HomepageSettings, SectionKey } from '@/lib/homepage';
import { Btn, Card, ErrorNote, Loading, PageHeader, Toast } from '@/components/admin-panel/ui';
import HomeBanner from '@/components/HomeBanner';

const input = 'mt-1 w-full rounded-lg border-0 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-indigo-500';

export default function HomepageAdmin() {
  const q = useQuery({ queryKey: ['admin', 'homepage'], queryFn: () => adminFetch<{ data: HomepageSettings }>('/settings/homepage').then((r) => r.data) });
  const [v, setV] = useState<HomepageSettings | null>(null);
  const [popular, setPopular] = useState('');
  const [toast, setToast] = useState<{ m: string; tone?: 'error' } | null>(null);

  useEffect(() => {
    if (q.data && !v) {
      setV(q.data); // eslint-disable-line react-hooks/set-state-in-effect -- start editing from the saved settings
      setPopular(q.data.hero.popular.join(', '));
    }
  }, [q.data, v]);

  const save = useMutation({
    mutationFn: (body: HomepageSettings) => adminFetch<{ data: HomepageSettings }>('/admin/settings/homepage', { method: 'PUT', body: JSON.stringify(body) }).then((r) => r.data),
    onSuccess: (saved) => {
      setV(saved);
      setPopular(saved.hero.popular.join(', '));
      setToast({ m: 'Saved. The homepage updates within a minute.' });
    },
    onError: (e) => setToast({ m: (e as Error).message, tone: 'error' }),
  });

  if (q.isLoading || !v) return q.error ? <ErrorNote error={q.error} /> : <Loading />;
  const setBanner = (k: keyof HomepageSettings['banner'], val: string | boolean) => setV({ ...v, banner: { ...v.banner, [k]: val } });
  const setHero = (k: 'title' | 'highlight' | 'subtitle', val: string) => setV({ ...v, hero: { ...v.hero, [k]: val } });

  return (
    <>
      <PageHeader
        title="Homepage"
        description="Announcement banner, headline text and which sections show on suqly.com. Admins only; every change is in the audit log."
        actions={
          <div className="flex gap-2">
            <a href={SITE_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-slate-700 ring-1 ring-slate-300"><ExternalLink className="h-4 w-4" /> View site</a>
            <Btn tone="primary" busy={save.isPending} onClick={() => save.mutate({ ...v, hero: { ...v.hero, popular: popular.split(',').map((p) => p.trim()).filter(Boolean) } })}><Save className="h-4 w-4" /> Save</Btn>
          </div>
        }
      />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Announcement banner">
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input type="checkbox" checked={v.banner.enabled} onChange={(e) => setBanner('enabled', e.target.checked)} /> Show the banner at the top of the homepage
          </label>
          <label className="mt-3 block text-sm font-medium text-slate-700">Text<input className={input} maxLength={160} value={v.banner.text} onChange={(e) => setBanner('text', e.target.value)} placeholder="e.g. Post your ad free during Ramadan" /></label>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">Link text<input className={input} maxLength={40} value={v.banner.linkText} onChange={(e) => setBanner('linkText', e.target.value)} placeholder="e.g. Post now" /></label>
            <label className="block text-sm font-medium text-slate-700">Link<input className={input} value={v.banner.href} onChange={(e) => setBanner('href', e.target.value)} placeholder="/sell or https://…" /></label>
          </div>
          <label className="mt-3 block text-sm font-medium text-slate-700">Style
            <select className={input} value={v.banner.tone} onChange={(e) => setBanner('tone', e.target.value)}>
              <option value="info">Blue (information)</option>
              <option value="promo">Colourful (promotion)</option>
              <option value="warning">Amber (notice)</option>
            </select>
          </label>
          <div className="mt-4 overflow-hidden rounded-xl ring-1 ring-slate-200">
            <HomeBanner banner={{ ...v.banner, enabled: !!v.banner.text }} />
            {!v.banner.text && <p className="p-3 text-xs text-slate-500">Preview appears when there is text.</p>}
          </div>
        </Card>
        <Card title="Headline">
          <label className="block text-sm font-medium text-slate-700">Title<input className={input} maxLength={60} value={v.hero.title} onChange={(e) => setHero('title', e.target.value)} /></label>
          <label className="mt-3 block text-sm font-medium text-slate-700">Coloured second line<input className={input} maxLength={60} value={v.hero.highlight} onChange={(e) => setHero('highlight', e.target.value)} /></label>
          <label className="mt-3 block text-sm font-medium text-slate-700">Subtitle<textarea className={input} rows={3} maxLength={200} value={v.hero.subtitle} onChange={(e) => setHero('subtitle', e.target.value)} /></label>
          <label className="mt-3 block text-sm font-medium text-slate-700">Popular searches (comma separated, up to 8)<input className={input} value={popular} onChange={(e) => setPopular(e.target.value)} /></label>
        </Card>
        <Card title="Sections">
          <ul className="grid gap-2 sm:grid-cols-2">
            {(Object.keys(HOMEPAGE_SECTIONS) as SectionKey[]).map((k) => (
              <li key={k}>
                <label className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
                  <input type="checkbox" checked={v.sections[k] !== false} onChange={(e) => setV({ ...v, sections: { ...v.sections, [k]: e.target.checked } })} /> {HOMEPAGE_SECTIONS[k]}
                </label>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-slate-500">The header, search box and footer always show.</p>
        </Card>
      </div>
      {toast && <Toast message={toast.m} tone={toast.tone} onDone={() => setToast(null)} />}
    </>
  );
}
