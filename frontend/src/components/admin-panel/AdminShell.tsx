'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { Activity, BadgeCheck, Bell, Command, Flag, KeyRound, Loader2, LogOut, Menu, Scale, ShieldCheck, UserX, X } from 'lucide-react';
import { AdminApiError, adminFetch, clearAdminToken, getAdminToken } from '@/lib/admin/api';
import { adminPath } from '@/lib/admin/host';
import { AdminBase, AdminLink } from './ui';
import CommandPalette from './CommandPalette';
import { NAV, navFor } from './nav';


type Me = { id: number; email: string; role: string };

function Frame({ base, children }: { base: string; children: React.ReactNode }) {
  const pathname = usePathname() ?? '/';
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const loginPath = adminPath(base, '/login');
  const isLogin = pathname === loginPath;

  const me = useQuery({
    queryKey: ['admin', 'me'],
    queryFn: () => adminFetch<{ data: Me }>('/admin/me').then((r) => r.data),
    enabled: !isLogin && !!getAdminToken(),
    retry: false,
    staleTime: 5 * 60_000,
  });

  // No token, expired token or not staff → back to sign in, returning here afterwards.
  useEffect(() => {
    if (isLogin) return;
    const status = me.error instanceof AdminApiError ? me.error.status : 0;
    if (!getAdminToken() || status === 401 || status === 403) {
      if (status) clearAdminToken();
      router.replace(`${loginPath}?next=${encodeURIComponent(pathname)}`);
    }
  }, [isLogin, me.error, pathname, loginPath, router]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setBellOpen(false);
  }, [pathname]);

  // Work waiting for staff, shown as sidebar badges and in the tab title.
  const counts = useQuery({
    queryKey: ['admin', 'counts'],
    queryFn: () => adminFetch<{ data: { pendingReports: number; pendingAppeals: number; userReports?: number; pendingApprovals?: number } }>('/admin/counts').then((r) => r.data),
    enabled: !!me.data,
    refetchInterval: 60_000,
  });
  const waiting = (counts.data?.pendingApprovals ?? 0) + (counts.data?.pendingReports ?? 0) + (counts.data?.pendingAppeals ?? 0) + (counts.data?.userReports ?? 0);
  useEffect(() => {
    if (isLogin) return;
    const base = document.title.replace(/^\(\d+\) /, '');
    document.title = waiting ? `(${waiting}) ${base}` : base;
  }, [waiting, pathname, isLogin]);

  if (isLogin) return <>{children}</>;
  if (!me.data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-400">
        <Loader2 className="h-6 w-6 animate-spin" aria-label="Checking your admin session" />
      </div>
    );
  }

  const active = (href: string) => {
    const full = adminPath(base, href);
    return href === '/' ? pathname === full : pathname === full || pathname.startsWith(`${full}/`);
  };

  const signOut = () => {
    clearAdminToken();
    router.replace(loginPath);
  };

  const nav = (
    <nav aria-label="Admin" className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3">
      {(['Monitor', 'Moderate', 'Manage', 'System'] as const).map((section) => (
        <div key={section} className="mb-2">
          <p className="px-3 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500">{section}</p>
          {navFor(me.data.role).filter((n) => n.section === section).map(({ href, label, icon: Icon, badge }) => (
        <AdminLink
          key={href}
          href={href}
          aria-current={active(href) ? 'page' : undefined}
          className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
            active(href) ? 'bg-white/10 text-white shadow-inner ring-1 ring-white/10' : 'text-slate-400 hover:bg-white/5 hover:text-white'
          }`}
        >
          <Icon className="h-4.5 w-4.5" aria-hidden="true" />
          <span className="flex-1">{label}</span>
          {badge && !!counts.data?.[badge] && (
            <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white" aria-label={`${counts.data[badge]} waiting`}>
              {counts.data[badge]}
            </span>
          )}
        </AdminLink>
          ))}
        </div>
      ))}
    </nav>
  );

  const brand = (
    <div className="flex items-center gap-3 px-6 py-6">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-indigo-500 via-violet-500 to-fuchsia-500 shadow-lg shadow-indigo-900/40">
        <ShieldCheck className="h-5 w-5 text-white" aria-hidden="true" />
      </span>
      <div className="leading-tight">
        <p className="font-bold text-white">Suqly Admin</p>
        <p className="text-xs text-slate-400">Control centre</p>
      </div>
    </div>
  );

  const account = (
    <div className="border-t border-white/10 p-4">
      <p className="truncate text-sm font-medium text-white">{me.data.email}</p>
      <p className="text-xs capitalize text-slate-400">{me.data.role}</p>
      <AdminLink href="/password" onClick={() => setMenuOpen(false)} className="mt-3 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/5 hover:text-white">
        <KeyRound className="h-4 w-4" aria-hidden="true" /> Change password
      </AdminLink>
      <AdminLink href="/security" onClick={() => setMenuOpen(false)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/5 hover:text-white">
        <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Two-step sign-in
      </AdminLink>
      <button type="button" onClick={signOut} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/5 hover:text-white">
        <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-slate-950 lg:flex">
        {brand}
        {nav}
        {account}
      </aside>

      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/60" onClick={() => setMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-slate-950">
            <button type="button" onClick={() => setMenuOpen(false)} className="absolute right-3 top-5 rounded-lg p-2 text-slate-400 hover:text-white" aria-label="Close menu">
              <X className="h-5 w-5" />
            </button>
            {brand}
            {nav}
            {account}
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200/70 bg-white/80 px-4 backdrop-blur sm:px-6">
          <button type="button" onClick={() => setMenuOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="flex flex-1 items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-left text-sm text-slate-500 hover:bg-slate-200/70 sm:max-w-md"
          >
            <Command className="h-4 w-4" aria-hidden="true" />
            <span className="flex-1">Search or jump to…</span>
            <kbd className="hidden rounded bg-white px-1.5 py-0.5 text-[11px] font-semibold text-slate-500 ring-1 ring-slate-200 sm:inline">Ctrl K</kbd>
          </button>
          <AdminLink href="/live" className="ml-auto hidden items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100 sm:flex">
            <Activity className="h-3.5 w-3.5" aria-hidden="true" /> Live
          </AdminLink>
          <div className="relative ml-auto sm:ml-0">
            <button type="button" onClick={() => setBellOpen((o) => !o)} aria-expanded={bellOpen} aria-label={`Notifications${waiting ? `, ${waiting} waiting` : ''}`} className="relative rounded-full p-2 text-slate-600 hover:bg-slate-100">
              <Bell className="h-5 w-5" />
              {waiting > 0 && <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">{waiting}</span>}
            </button>
            {bellOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setBellOpen(false)} aria-hidden="true" />
                <div className="absolute right-0 top-11 z-40 w-72 overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
                  <p className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-800">Waiting for you</p>
                  {[
                    { href: '/approvals', icon: BadgeCheck, text: 'Ads waiting for approval', n: counts.data?.pendingApprovals ?? 0, tone: 'bg-emerald-50 text-emerald-600' },
                    { href: '/reports', icon: Flag, text: 'Open reports', n: counts.data?.pendingReports ?? 0, tone: 'bg-rose-50 text-rose-600' },
                    { href: '/appeals', icon: Scale, text: 'Appeals to decide', n: counts.data?.pendingAppeals ?? 0, tone: 'bg-indigo-50 text-indigo-600' },
                    { href: '/user-reports', icon: UserX, text: 'People reported from chat', n: counts.data?.userReports ?? 0, tone: 'bg-amber-50 text-amber-600' },
                  ].map((i) => (
                    <AdminLink key={i.href} href={i.href} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50">
                      <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${i.tone}`}><i.icon className="h-4 w-4" /></span>
                      <span className="flex-1 text-sm text-slate-700">{i.text}</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${i.n ? 'bg-rose-500 text-white' : 'bg-slate-100 text-slate-500'}`}>{i.n}</span>
                    </AdminLink>
                  ))}
                  {!waiting && <p className="border-t border-slate-100 px-4 py-3 text-xs text-emerald-600">You are all caught up.</p>}
                </div>
              </>
            )}
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          {/* Admin-only pages are hidden from moderators' menu; a direct link shows this instead of a form they can't save. */}
          {me.data.role !== 'admin' && NAV.some((n) => n.adminOnly && active(n.href)) ? (
            <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200/70">
              <ShieldCheck className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
              <h1 className="mt-3 text-lg font-bold text-slate-900">Admins only</h1>
              <p className="mt-1 text-sm text-slate-600">This page is for admins. Ask an admin if something here needs changing.</p>
              <AdminLink href="/" className="mt-4 inline-block text-sm font-semibold text-indigo-600 hover:underline">Back to overview</AdminLink>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}

export default function AdminShell({ base, children }: { base: string; children: React.ReactNode }) {
  const client = useMemo(
    () => new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: true, staleTime: 15_000, retry: (n, e) => !(e instanceof AdminApiError && e.status < 500) && n < 2 } } }),
    [],
  );
  return (
    <AdminBase.Provider value={base}>
      <QueryClientProvider client={client}>
        <Frame base={base}>{children}</Frame>
      </QueryClientProvider>
    </AdminBase.Provider>
  );
}
