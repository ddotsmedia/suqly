'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Hash, ListChecks, Search, User } from 'lucide-react';
import { adminFetch, qs } from '@/lib/admin/api';
import { NAV } from './nav';
import { useAdminHref } from './ui';

type Item = { key: string; label: string; hint?: string; href: string; icon: React.ComponentType<{ className?: string }> };

// Ctrl/Cmd+K: jump to a page, a user or a listing by name, email or id.
export default function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const to = useAdminHref();
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const [cursor, setCursor] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQ('');
      setCursor(0);
      setTimeout(() => input.current?.focus(), 0);
    }
  }, [open]);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 200);
    return () => clearTimeout(t);
  }, [q]);

  const search = useQuery({
    queryKey: ['admin', 'palette', debounced],
    enabled: open && debounced.length >= 2,
    queryFn: async () => {
      const [users, listings] = await Promise.all([
        adminFetch(`/admin/users${qs({ q: debounced, limit: 5 })}`),
        adminFetch(`/admin/listings${qs({ q: debounced, limit: 5 })}`),
      ]);
      return { users: users.data as any[], listings: listings.data as any[] };
    },
  });

  const items: Item[] = useMemo(() => {
    const term = q.trim().toLowerCase();
    const pages = NAV.filter((n) => !term || n.label.toLowerCase().includes(term)).map((n) => ({ key: `p${n.href}`, label: n.label, hint: 'Page', href: n.href, icon: n.icon }));
    const users = (search.data?.users ?? []).map((u) => ({ key: `u${u.id}`, label: u.displayName || u.email || `User #${u.id}`, hint: `User #${u.id} · ${u.email ?? ''}`, href: `/users/${u.id}`, icon: User }));
    const listings = (search.data?.listings ?? []).map((l) => ({ key: `l${l.id}`, label: l.title, hint: `Listing #${l.id} · ${l.status}`, href: `/listings?q=${l.id}`, icon: ListChecks }));
    const byId = /^\d{1,9}$/.test(term)
      ? [
          { key: 'gu', label: `Open user #${term}`, href: `/users/${term}`, icon: Hash },
          { key: 'gl', label: `Find listing #${term}`, href: `/listings?q=${term}`, icon: Hash },
        ]
      : [];
    return [...byId, ...pages, ...users, ...listings];
  }, [q, search.data]);

  useEffect(() => setCursor(0), [items.length]);

  if (!open) return null;

  const go = (item: Item) => {
    onClose();
    router.push(to(item.href));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/50 p-4 pt-[12vh] backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Search the admin panel" className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
        <div className="flex items-center gap-3 border-b border-slate-100 px-4">
          <Search className="h-5 w-5 text-slate-400" aria-hidden="true" />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'ArrowDown') { e.preventDefault(); setCursor((c) => Math.min(c + 1, items.length - 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); }
              if (e.key === 'Enter' && items[cursor]) go(items[cursor]);
            }}
            placeholder="Search users, listings, pages… or type an id"
            aria-label="Search"
            className="h-14 flex-1 border-0 bg-transparent text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0"
          />
          <kbd className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-500">Esc</kbd>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-2" role="listbox" aria-label="Results">
          {items.map((item, i) => (
            <li key={item.key} role="option" aria-selected={i === cursor}>
              <button
                type="button"
                onMouseEnter={() => setCursor(i)}
                onClick={() => go(item)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left ${i === cursor ? 'bg-indigo-50 text-indigo-900' : 'text-slate-700'}`}
              >
                <item.icon className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{item.label}</span>
                  {item.hint && <span className="block truncate text-xs text-slate-500">{item.hint}</span>}
                </span>
                {i === cursor && <ArrowRight className="h-4 w-4 text-indigo-500" aria-hidden="true" />}
              </button>
            </li>
          ))}
          {!items.length && <li className="px-3 py-8 text-center text-sm text-slate-500">{search.isFetching ? 'Searching…' : 'No matches'}</li>}
        </ul>
      </div>
    </div>
  );
}
