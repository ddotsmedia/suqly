'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BadgeCheck, Download } from 'lucide-react';
import { adminFetch, qs, type Paged } from '@/lib/admin/api';
import { ago, downloadCsv } from '@/lib/admin/format';
import { AdminLink, Badge, Btn, Card, Empty, ErrorNote, Loading, PageHeader, Pager, SearchBox, Select, Toast } from '@/components/admin-panel/ui';

type Row = { id: number; displayName: string | null; email: string; phone: string | null; role: string; emailVerified: boolean; phoneVerified: boolean; createdAt: string; listingCount: number };

export default function UsersAdminPage() {
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => setPage(1), [q, role, sort]);

  const list = useQuery({
    queryKey: ['admin', 'users', q, role, sort, page],
    queryFn: () => adminFetch<Paged<Row>>(`/admin/users${qs({ q, role, sort, page, limit: 25 })}`),
    placeholderData: (prev) => prev,
  });

  const exportCsv = async () => {
    setExporting(true);
    try {
      const rows: Row[] = [];
      for (let p = 1; p <= 20; p++) {
        const r = await adminFetch<Paged<Row>>(`/admin/users${qs({ q, role, sort, page: p, limit: 100 })}`);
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
      </div>
      <Card className="overflow-hidden">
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
                    <th className="px-4 py-3 text-right"><span className="sr-only">Actions</span></th>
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
                      <td className="px-4 py-3"><Badge value={u.role} /></td>
                      <td className="px-4 py-3 text-right text-slate-700">{u.listingCount}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-500">{ago(u.createdAt)}</td>
                      <td className="px-4 py-3 text-right">
                        <AdminLink href={`/users/${u.id}`} className="inline-flex rounded-lg px-3 py-1.5 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200 hover:bg-indigo-50">Manage</AdminLink>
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
      {toast && <Toast message={toast} tone="error" onDone={() => setToast(null)} />}
    </>
  );
}
