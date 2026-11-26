'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BadgeCheck, Download, Settings2, Trash2 } from 'lucide-react';
import { adminFetch, qs, type Paged } from '@/lib/admin/api';
import { ago, downloadCsv } from '@/lib/admin/format';
import { AdminLink, Badge, Btn, Card, Dialog, Empty, ErrorNote, Loading, PageHeader, Pager, SearchBox, Select, Toast } from '@/components/admin-panel/ui';

type Row = { id: number; username?: string; displayName: string | null; email: string; phone: string | null; role: string; emailVerified: boolean; phoneVerified: boolean; createdAt: string; listingCount: number; suspendedAt?: string | null };

export default function UsersAdminPage() {
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [sort, setSort] = useState('newest');
  const [deleted, setDeleted] = useState('');
  const [suspended, setSuspended] = useState('');
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [del, setDel] = useState<Row | null>(null);
  const [typed, setTyped] = useState('');
  const client = useQueryClient();
  const me = useQuery({ queryKey: ['admin', 'me'], queryFn: () => adminFetch<{ data: { id: number; role: string } }>('/admin/me').then((r) => r.data) });
  const isDeleted = (u: Row) => !!u.username?.startsWith('deleted-');
  // Same rules as the API: admins only, never yourself or another staff account.
  const canDelete = (u: Row) => me.data?.role === 'admin' && me.data.id !== u.id && !['admin', 'moderator', 'staff'].includes(u.role) && !isDeleted(u);
  const remove = useMutation({
    mutationFn: (id: number) => adminFetch(`/admin/users/${id}/delete`, { method: 'POST', body: JSON.stringify({ confirm: 'DELETE' }) }),
    onSuccess: () => {
      setDone(`Deleted ${del?.email ?? 'the account'}.`);
      setDel(null);
      setTyped('');
      client.invalidateQueries({ queryKey: ['admin'] });
    },
    onError: (e) => setToast((e as Error).message),
  });

  useEffect(() => {
    const t = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => setPage(1), [q, role, sort, deleted, suspended]);

  const list = useQuery({
    queryKey: ['admin', 'users', q, role, sort, deleted, suspended, page],
    queryFn: () => adminFetch<Paged<Row>>(`/admin/users${qs({ q, role, sort, deleted, suspended, page, limit: 25 })}`),
    placeholderData: (prev) => prev,
  });

  const exportCsv = async () => {
    setExporting(true);
    try {
      const rows: Row[] = [];
      for (let p = 1; p <= 20; p++) {
        const r = await adminFetch<Paged<Row>>(`/admin/users${qs({ q, role, sort, deleted, suspended, page: p, limit: 100 })}`);
        rows.push(...r.data);
        if (p >= r.pages) break;
      }
      downloadCsv('suqly-users', rows.map((u) => ({ id: u.id, name: u.displayName ?? '', email: u.email, phone: u.phone ?? '', role: u.role, emailVerified: u.emailVerified, phoneVerified: u.phoneVerified, listings: u.listingCount, joined: u.createdAt })));
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setExporting(false);
    }
  };

  const rows = list.data?.data ?? [];

  return (
    <>
      <PageHeader title="Users" description="Search by name, email, phone or id. Open a user to edit details, verify them, take their ads offline, reset their password or delete the account." actions={<Btn onClick={exportCsv} busy={exporting}><Download className="h-4 w-4" /> Export CSV</Btn>} />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <SearchBox value={search} onChange={setSearch} placeholder="Name, email, phone or id" />
        <Select label="Role" value={role} onChange={setRole} options={[['', 'All roles'], ['buyer', 'Buyer'], ['seller', 'Seller'], ['merchant', 'Merchant'], ['moderator', 'Moderator'], ['admin', 'Admin']]} />
        <Select label="Sort" value={sort} onChange={setSort} options={[['newest', 'Newest first'], ['oldest', 'Oldest first']]} />
        <Select label="Deleted accounts" value={deleted} onChange={setDeleted} options={[['', 'Hide deleted'], ['include', 'Include deleted'], ['only', 'Only deleted']]} />
        <Select label="Suspended" value={suspended} onChange={setSuspended} options={[['', 'All accounts'], ['only', 'Only suspended']]} />
      </div>
      {/* Phones: cards with the actions in view. Larger screens: table. */}
      <div className="space-y-3 md:hidden">
        {list.isLoading && <Loading />}
        {list.error && <ErrorNote error={list.error} />}
        {list.data && !rows.length && <Card><Empty title="No users match" /></Card>}
        {rows.map((u) => (
          <div key={u.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <AdminLink href={`/users/${u.id}`} className="block truncate font-semibold text-slate-900">{u.displayName || '(no name)'}</AdminLink>
                <p className="flex items-center gap-1 truncate text-xs text-slate-500">#{u.id} · <span className="truncate">{u.email}</span>{u.emailVerified && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" aria-label="Email verified" />}</p>
                <p className="text-xs text-slate-500">{u.phone || 'No mobile'} · {u.listingCount} ads · joined {ago(u.createdAt)}</p>
              </div>
              {isDeleted(u) ? <Badge value="rejected" text="Deleted" /> : u.suspendedAt ? <Badge value="rejected" text="Suspended" /> : <Badge value={u.role} />}
            </div>
            {!isDeleted(u) && (
              <div className="mt-3 flex gap-2">
                <AdminLink href={`/users/${u.id}`} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white"><Settings2 className="h-4 w-4" /> Manage</AdminLink>
                {canDelete(u) && <Btn tone="danger" onClick={() => setDel(u)} aria-label={`Delete ${u.email}`}><Trash2 className="h-4 w-4" /> Delete</Btn>}
              </div>
            )}
          </div>
        ))}
        {list.data && list.data.total > 0 && <div className="rounded-2xl bg-white ring-1 ring-slate-200/70"><Pager page={list.data.page} pages={list.data.pages} total={list.data.total} onPage={setPage} /></div>}
      </div>

      <Card className="hidden overflow-hidden md:block">
        <div className="-m-5">
          {list.isLoading && <Loading />}
          {list.error && <ErrorNote error={list.error} />}
          {list.data && !rows.length && <Empty title="No users match" />}
          {rows.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3 text-right">Ads</th>
                    <th className="px-4 py-3">Joined</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <AdminLink href={`/users/${u.id}`} className="font-medium text-slate-900 hover:underline">{u.displayName || '(no name)'}</AdminLink>
                        <p className="flex items-center gap-1 text-xs text-slate-500">
                          #{u.id} · {u.email}
                          {u.emailVerified && <BadgeCheck className="h-3.5 w-3.5 text-emerald-500" aria-label="Email verified" />}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{u.phone || '—'}{u.phoneVerified && <BadgeCheck className="ml-1 inline h-3.5 w-3.5 text-emerald-500" aria-label="Phone verified" />}</td>
                      <td className="px-4 py-3">{isDeleted(u) ? <Badge value="rejected" text="Deleted" /> : u.suspendedAt ? <Badge value="rejected" text="Suspended" /> : <Badge value={u.role} />}</td>
                      <td className="px-4 py-3 text-right text-slate-700">{u.listingCount}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-500">{ago(u.createdAt)}</td>
                      <td className="px-4 py-3">
                        {!isDeleted(u) && (
                          <div className="flex justify-end gap-2">
                            <AdminLink href={`/users/${u.id}`} className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200 hover:bg-indigo-50"><Settings2 className="h-3.5 w-3.5" /> Manage</AdminLink>
                            {canDelete(u) && <Btn size="sm" tone="danger" onClick={() => setDel(u)} aria-label={`Delete ${u.email}`}><Trash2 className="h-3.5 w-3.5" /> Delete</Btn>}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {list.data && list.data.total > 0 && <Pager page={list.data.page} pages={list.data.pages} total={list.data.total} onPage={setPage} />}
        </div>
      </Card>

      <Dialog open={!!del} title="Delete this account?" onClose={() => { setDel(null); setTyped(''); }}>
        <p className="text-sm text-slate-600">
          <b>{del?.displayName || del?.email}</b> ({del?.email}) is permanently removed: name, email, mobile and saved data are erased, all their ads are taken down and they are signed out. Ads, messages and reviews stay as history. This cannot be undone.
        </p>
        <p className="mt-3 text-sm text-slate-600">Type <b>DELETE</b> to confirm.</p>
        <input value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="Type DELETE to confirm" autoComplete="off" autoCapitalize="characters" className="mt-1.5 w-full rounded-lg border-0 px-3 py-2 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-rose-500" />
        <div className="mt-5 flex justify-end gap-2">
          <Btn tone="ghost" onClick={() => { setDel(null); setTyped(''); }}>Cancel</Btn>
          <Btn tone="danger" busy={remove.isPending} disabled={typed !== 'DELETE'} onClick={() => del && remove.mutate(del.id)}><Trash2 className="h-4 w-4" /> Delete account</Btn>
        </div>
      </Dialog>
      {done && <Toast message={done} onDone={() => setDone(null)} />}
      {toast && <Toast message={toast} tone="error" onDone={() => setToast(null)} />}
    </>
  );
}
