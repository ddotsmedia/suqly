'use client';

import { FormEvent, use, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Ban, BadgeCheck, Copy, EyeOff, ExternalLink, Flag, KeyRound, ListChecks, MessageCircle, RotateCcw, Send, ShieldCheck, Star, Trash2 } from 'lucide-react';
import { adminFetch } from '@/lib/admin/api';
import { ago, label, money, when } from '@/lib/admin/format';
import { SITE_URL } from '@/lib/site';
import { AdminLink, Badge, Btn, Card, Dialog, ErrorNote, Loading, Select, Stat, Toast } from '@/components/admin-panel/ui';

type Detail = {
  user: {
    id: number; username: string; displayName: string | null; email: string; phone: string | null; role: string; emailVerified: boolean; phoneVerified: boolean;
    idVerified: boolean; profileVerified: boolean; sellerBio: string | null; createdAt: string; deleted: boolean;
    suspendedAt: string | null; suspensionReason: string | null;
  };
  listings: { id: number; title: string; status: string; category: string; price: string; currency: string; createdAt: string; viewCount: number }[];
  stats: { listingCount: number; reportsAgainst: number; reviewsReceived: number; reviewsGiven: number; messagesSent: number; liveAds: number; heldAds: number };
};
type Confirm = 'hide' | 'restore' | 'reset' | 'reset2fa' | 'delete' | 'suspend' | 'unsuspend' | null;

const STAFF = ['admin', 'moderator', 'staff'];
const field = 'mt-1 block w-full rounded-lg border-0 px-3 py-2 text-sm text-slate-800 ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-indigo-500';
const VERIFY: { key: 'emailVerified' | 'phoneVerified' | 'idVerified' | 'profileVerified'; name: string; hint: string }[] = [
  { key: 'emailVerified', name: 'Email verified', hint: 'The email address belongs to them' },
  { key: 'phoneVerified', name: 'Mobile verified', hint: 'The mobile number belongs to them' },
  { key: 'idVerified', name: 'Emirates ID checked', hint: 'Shows a verified badge to buyers' },
  { key: 'profileVerified', name: 'Trusted seller', hint: 'Highlights the store as verified' },
];

function Switch({ on, onChange, label: name, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={name} disabled={disabled} onClick={() => onChange(!on)} className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-40 ${on ? 'bg-emerald-500' : 'bg-slate-300'}`}>
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-5.5' : 'left-0.5'}`} />
    </button>
  );
}

export default function AdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const client = useQueryClient();
  const [role, setRole] = useState('');
  const [toast, setToast] = useState<{ m: string; tone?: 'error' } | null>(null);
  const [edit, setEdit] = useState<{ displayName: string; email: string; phone: string; sellerBio: string } | null>(null);
  const [msg, setMsg] = useState({ title: '', message: '' });
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [note, setNote] = useState('');
  const [typed, setTyped] = useState('');
  const [tempPassword, setTempPassword] = useState<string | null>(null);

  const me = useQuery({ queryKey: ['admin', 'me'], queryFn: () => adminFetch<{ data: { id: number; role: string } }>('/admin/me').then((r) => r.data) });
  const q = useQuery({ queryKey: ['admin', 'user', id], queryFn: () => adminFetch<{ data: Detail }>(`/admin/users/${encodeURIComponent(id)}`).then((r) => r.data) });

  const ok = (m: string) => {
    setToast({ m });
    client.invalidateQueries({ queryKey: ['admin'] });
  };
  const fail = (e: unknown) => setToast({ m: (e as Error).message, tone: 'error' });
  const call = (path: string, method: string, body?: unknown) => adminFetch<{ data: any }>(`/admin/users/${id}${path}`, { method, body: body === undefined ? undefined : JSON.stringify(body) }).then((r) => r.data);

  const saveRole = useMutation({ mutationFn: () => call('/role', 'PATCH', { role }), onSuccess: () => { ok(`Role changed to ${label(role)}`); setRole(''); }, onError: fail });
  const saveProfile = useMutation({
    mutationFn: (body: NonNullable<typeof edit>) => call('', 'PATCH', body),
    onSuccess: (r) => { setEdit(null); ok(r.changed.length ? 'Details saved' : 'Nothing changed'); },
    onError: fail,
  });
  const verify = useMutation({ mutationFn: (body: Record<string, boolean>) => call('/verify', 'PATCH', body), onSuccess: () => ok('Verification updated'), onError: fail });
  const ads = useMutation({
    mutationFn: (action: 'hide' | 'restore') => call('/ads', 'POST', { action, note }),
    onSuccess: (r, action) => { setConfirm(null); setNote(''); ok(r.changed ? `${r.changed} ad${r.changed === 1 ? '' : 's'} ${action === 'hide' ? 'taken offline' : 'restored'}. The user has been told.` : 'No ads to change'); },
    onError: fail,
  });
  const suspension = useMutation({
    mutationFn: (action: 'suspend' | 'unsuspend') => call(`/${action}`, 'POST', action === 'suspend' ? { reason: note } : undefined),
    onSuccess: (r, action) => {
      setConfirm(null);
      setNote('');
      ok(action === 'suspend'
        ? `Account suspended${r.adsHeld ? `, ${r.adsHeld} ad${r.adsHeld === 1 ? '' : 's'} put on hold` : ''}. They are signed out everywhere.`
        : `Suspension lifted${r.adsRestored ? `, ${r.adsRestored} ad${r.adsRestored === 1 ? '' : 's'} back online` : ''}.`);
    },
    onError: fail,
  });
  const message = useMutation({
    mutationFn: () => call('/message', 'POST', msg),
    onSuccess: () => { setMsg({ title: '', message: '' }); ok('Message sent to their notifications'); },
    onError: fail,
  });
  const reset = useMutation({
    mutationFn: () => call('/reset-password', 'POST'),
    onSuccess: (r) => { setConfirm(null); setTempPassword(r.password); client.invalidateQueries({ queryKey: ['admin', 'audit'] }); },
    onError: fail,
  });
  const reset2fa = useMutation({
    mutationFn: () => call('/reset-two-step', 'POST'),
    onSuccess: () => { setConfirm(null); ok('Two-step sign-in turned off. They can sign in with their password and set it up again.'); client.invalidateQueries({ queryKey: ['admin', 'audit'] }); },
    onError: fail,
  });
  const remove = useMutation({
    mutationFn: () => call('/delete', 'POST', { confirm: typed }),
    onSuccess: () => { setConfirm(null); setTyped(''); ok('Account deleted. Personal details removed and ads taken down.'); },
    onError: fail,
  });

  const u = q.data?.user;
  const isAdmin = me.data?.role === 'admin';
  const isSelf = !!u && me.data?.id === u.id;
  const canManage = !!u && !u.deleted && !isSelf && (isAdmin || !STAFF.includes(u.role));

  const submitProfile = (e: FormEvent) => {
    e.preventDefault();
    if (edit) saveProfile.mutate(edit);
  };

  return (
    <>
      <AdminLink href="/users" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Users
      </AdminLink>
      {q.isLoading && <Loading />}
      {q.error && <ErrorNote error={q.error} />}
      {q.data && u && (
        <div className="space-y-6">
          <div className="flex flex-col gap-4 rounded-2xl bg-linear-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-lg sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-xl font-bold ring-1 ring-white/20">
                {(u.displayName || u.email || '?').slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <h1 className="truncate text-xl font-bold">{u.displayName || '(no name)'}</h1>
                <p className="break-all text-sm text-indigo-200">#{u.id} · {u.email} · {u.phone || 'no mobile'}</p>
                <p className="mt-1 text-xs text-indigo-300">Joined {when(u.createdAt)}</p>
                {u.suspendedAt && <p className="mt-1 text-xs text-rose-200">Suspended {when(u.suspendedAt)}: {u.suspensionReason}</p>}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge value={u.role} />
              {u.deleted && <Badge value="rejected" text="Deleted" />}
              {u.suspendedAt && <Badge value="rejected" text="Suspended" />}
              {u.idVerified && <Badge value="approved" text="ID checked" />}
              {u.profileVerified && <Badge value="approved" text="Trusted seller" />}
              <a href={`${SITE_URL}/stores/${u.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20">
                Public profile <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Quick actions up top, so nothing important is buried at the bottom on phones. */}
          {canManage && (
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap" role="toolbar" aria-label="User actions">
              <Btn onClick={() => { setEdit({ displayName: u.displayName ?? '', email: u.email ?? '', phone: u.phone ?? '', sellerBio: u.sellerBio ?? '' }); document.getElementById('details')?.scrollIntoView({ behavior: 'smooth' }); }} className="shrink-0">Edit details</Btn>
              <Btn onClick={() => document.getElementById('message')?.scrollIntoView({ behavior: 'smooth' })} className="shrink-0"><Send className="h-4 w-4" /> Message</Btn>
              <Btn tone="danger" disabled={!q.data.stats.liveAds} onClick={() => setConfirm('hide')} className="shrink-0"><EyeOff className="h-4 w-4" /> Ads offline</Btn>
              <Btn onClick={() => setConfirm('restore')} className="shrink-0"><RotateCcw className="h-4 w-4" /> Restore ads</Btn>
              {u.suspendedAt
                ? <Btn onClick={() => setConfirm('unsuspend')} className="shrink-0"><ShieldCheck className="h-4 w-4" /> Unsuspend</Btn>
                : <Btn tone="danger" onClick={() => setConfirm('suspend')} className="shrink-0"><Ban className="h-4 w-4" /> Suspend</Btn>}
              {isAdmin && <Btn onClick={() => setConfirm('reset')} className="shrink-0"><KeyRound className="h-4 w-4" /> Reset password</Btn>}
              {isAdmin && <Btn tone="danger" onClick={() => setConfirm('delete')} className="shrink-0"><Trash2 className="h-4 w-4" /> Delete account</Btn>}
            </div>
          )}

          {!canManage && (
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
              {u.deleted ? 'This account was deleted. Only its history is kept.' : isSelf ? 'This is your own account. Change your details under Change password or on suqly.com/account.' : 'Only admins can change staff accounts.'}
            </p>
          )}

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <Stat label="Live ads" value={q.data.stats.liveAds} hint={`${q.data.stats.listingCount} in total · ${q.data.stats.heldAds} on hold`} icon={ListChecks} tone="from-teal-500 to-emerald-500" />
            <Stat label="Reports on their ads" value={q.data.stats.reportsAgainst} icon={Flag} tone={q.data.stats.reportsAgainst ? 'from-rose-500 to-orange-500' : 'from-slate-400 to-slate-500'} />
            <Stat label="Reviews received" value={q.data.stats.reviewsReceived} hint={`${q.data.stats.reviewsGiven} given`} icon={Star} tone="from-amber-500 to-orange-500" />
            <Stat label="Messages sent" value={q.data.stats.messagesSent} icon={MessageCircle} tone="from-pink-500 to-fuchsia-500" />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <Card
                id="details"
                title="Details"
                action={canManage && !edit && (
                  <Btn size="sm" onClick={() => setEdit({ displayName: u.displayName ?? '', email: u.email ?? '', phone: u.phone ?? '', sellerBio: u.sellerBio ?? '' })}>Edit</Btn>
                )}
              >
                {edit ? (
                  <form onSubmit={submitProfile} className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-sm font-medium text-slate-700">Name<input value={edit.displayName} maxLength={100} onChange={(e) => setEdit({ ...edit, displayName: e.target.value })} className={field} /></label>
                    <label className="block text-sm font-medium text-slate-700">Email<input type="email" value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} className={field} /></label>
                    <label className="block text-sm font-medium text-slate-700">Mobile<input value={edit.phone} inputMode="tel" placeholder="050 123 4567" onChange={(e) => setEdit({ ...edit, phone: e.target.value })} className={field} /><span className="mt-1 block text-xs font-normal text-slate-500">Leave empty to remove the number.</span></label>
                    <label className="block text-sm font-medium text-slate-700 sm:col-span-2">About (store description)<textarea value={edit.sellerBio} rows={3} maxLength={1000} onChange={(e) => setEdit({ ...edit, sellerBio: e.target.value })} className={field} /></label>
                    <p className="text-xs text-slate-500 sm:col-span-2">Changing the email or mobile marks it as not verified until the user confirms it.</p>
                    <div className="flex gap-2 sm:col-span-2">
                      <Btn tone="primary" type="submit" busy={saveProfile.isPending}>Save</Btn>
                      <Btn tone="ghost" onClick={() => setEdit(null)}>Cancel</Btn>
                    </div>
                  </form>
                ) : (
                  <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                    {[
                      ['Name', u.displayName || '—'],
                      ['Username', u.username],
                      ['Email', u.email],
                      ['Mobile', u.phone || '—'],
                    ].map(([k, v]) => (
                      <div key={k}><dt className="text-xs text-slate-500">{k}</dt><dd className="break-all font-medium text-slate-800">{v}</dd></div>
                    ))}
                    <div className="sm:col-span-2"><dt className="text-xs text-slate-500">About</dt><dd className="whitespace-pre-line text-slate-700">{u.sellerBio || '—'}</dd></div>
                  </dl>
                )}
              </Card>

              <Card title={`Ads (latest ${q.data.listings.length} of ${q.data.stats.listingCount})`}>
                {q.data.listings.length ? (
                  <ul className="-my-2 divide-y divide-slate-100">
                    {q.data.listings.map((l) => (
                      <li key={l.id} className="flex items-center gap-3 py-2.5">
                        <a href={`${SITE_URL}/listings/${l.id}`} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-slate-800 hover:underline">{l.title}</span>
                          <span className="block text-xs text-slate-500">#{l.id} · {label(l.category)} · {money(l.price, l.currency)} · {l.viewCount} views</span>
                        </a>
                        <Badge value={l.status} />
                        <span className="hidden w-16 text-right text-xs text-slate-400 sm:block">{ago(l.createdAt)}</span>
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-sm text-slate-500">No ads.</p>}
              </Card>

              {canManage && (
                <Card title="Send a message" id="message">
                  <form onSubmit={(e) => { e.preventDefault(); message.mutate(); }} className="space-y-3">
                    <input value={msg.title} maxLength={120} placeholder="Title, e.g. Please update your photos" onChange={(e) => setMsg({ ...msg, title: e.target.value })} className={field} aria-label="Title" />
                    <textarea value={msg.message} maxLength={1000} rows={3} placeholder="Your message. It appears on their Notifications page." onChange={(e) => setMsg({ ...msg, message: e.target.value })} className={field} aria-label="Message" />
                    <Btn tone="primary" type="submit" busy={message.isPending} disabled={msg.title.trim().length < 3 || msg.message.trim().length < 5}><Send className="h-4 w-4" /> Send</Btn>
                  </form>
                </Card>
              )}
            </div>

            <div className="space-y-6">
              <Card title="Verification">
                <ul className="space-y-3">
                  {VERIFY.map((v) => (
                    <li key={v.key} className="flex items-center justify-between gap-3">
                      <div>
                        <p className="flex items-center gap-1 text-sm font-medium text-slate-800">{u[v.key] && <BadgeCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />}{v.name}</p>
                        <p className="text-xs text-slate-500">{v.hint}</p>
                      </div>
                      <Switch label={v.name} on={u[v.key]} disabled={!canManage || verify.isPending} onChange={(val) => verify.mutate({ [v.key]: val })} />
                    </li>
                  ))}
                </ul>
              </Card>

              <Card title="Role">
                <p className="text-sm text-slate-600">Current role: <Badge value={u.role} /></p>
                {isAdmin && canManage ? (
                  <div className="mt-4 space-y-3">
                    <Select label="New role" value={role} onChange={setRole} options={[['', 'Choose a role…'], ...['buyer', 'seller', 'merchant', 'moderator', 'admin'].filter((r) => r !== u.role).map((r) => [r, label(r)] as [string, string])]} />
                    <p className="text-xs text-slate-500">Moderators can handle reports, listings and reviews. Admins can also change roles.</p>
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-slate-500">{isSelf ? 'You cannot change your own role.' : 'Only admins can change roles.'}</p>
                )}
              </Card>

              {canManage && (
                <Card title="Ads and access">
                  <div className="space-y-3">
                    <Btn className="w-full" tone="danger" disabled={!q.data.stats.liveAds} onClick={() => setConfirm('hide')}><EyeOff className="h-4 w-4" /> Take all {q.data.stats.liveAds} live ads offline</Btn>
                    <Btn className="w-full" onClick={() => setConfirm('restore')}><RotateCcw className="h-4 w-4" /> Restore ads taken offline here</Btn>
                    {isAdmin && <Btn className="w-full" onClick={() => setConfirm('reset')}><KeyRound className="h-4 w-4" /> Reset password</Btn>}
                    {isAdmin && STAFF.includes(u.role) && <Btn className="w-full" onClick={() => setConfirm('reset2fa')}><ShieldCheck className="h-4 w-4" /> Reset two-step sign-in</Btn>}
                  </div>
                  <p className="mt-3 text-xs text-slate-500">Ads put on hold after a report are handled in Reports and Appeals, not here.</p>
                </Card>
              )}

              {canManage && isAdmin && (
                <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-rose-200">
                  <h2 className="text-sm font-semibold text-rose-700">Delete account</h2>
                  <p className="mt-1 text-xs text-slate-600">Removes their name, email, mobile and saved data, takes all their ads down and signs them out everywhere. Ads, messages and reviews stay as history. This cannot be undone.</p>
                  <Btn className="mt-3" tone="danger" size="sm" onClick={() => setConfirm('delete')}><Trash2 className="h-4 w-4" /> Delete account…</Btn>
                </section>
              )}
            </div>
          </div>
        </div>
      )}

      <Dialog open={!!role} title="Change role?" onClose={() => setRole('')}>
        <p className="text-sm text-slate-600">
          {u?.email} becomes <b>{label(role)}</b>. {(role === 'admin' || role === 'moderator') && 'They will be able to sign in to this panel.'}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Btn tone="ghost" onClick={() => setRole('')}>Cancel</Btn>
          <Btn tone="primary" busy={saveRole.isPending} onClick={() => saveRole.mutate()}>Change role</Btn>
        </div>
      </Dialog>

      <Dialog open={confirm === 'hide' || confirm === 'restore'} title={confirm === 'hide' ? 'Take all their ads offline?' : 'Restore their ads?'} onClose={() => setConfirm(null)}>
        <p className="text-sm text-slate-600">
          {confirm === 'hide'
            ? `${q.data?.stats.liveAds ?? 0} live ads go on hold and disappear from the site. The user is told. You can restore them here later.`
            : 'Ads you took offline from this page go live again. The user is told.'}
        </p>
        <label className="mt-4 block text-sm font-medium text-slate-700">
          Note to the user <span className="font-normal text-slate-400">(optional)</span>
          <textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 300))} rows={2} placeholder={confirm === 'hide' ? 'e.g. Duplicate ads, please remove the copies' : ''} className={field} />
        </label>
        <div className="mt-5 flex justify-end gap-2">
          <Btn tone="ghost" onClick={() => setConfirm(null)}>Cancel</Btn>
          <Btn tone={confirm === 'hide' ? 'danger' : 'primary'} busy={ads.isPending} onClick={() => (confirm === 'hide' || confirm === 'restore') && ads.mutate(confirm)}>{confirm === 'hide' ? 'Take offline' : 'Restore'}</Btn>
        </div>
      </Dialog>

      <Dialog open={confirm === 'suspend' || confirm === 'unsuspend'} title={confirm === 'suspend' ? 'Suspend this account?' : 'Lift the suspension?'} onClose={() => { setConfirm(null); setNote(''); }}>
        <p className="text-sm text-slate-600">
          {confirm === 'suspend'
            ? `They are signed out everywhere and cannot sign in or chat. Their ${q.data?.stats.liveAds ?? 0} live ads go on hold. They see the reason in a notification.`
            : 'They can sign in again, and the ads this suspension took offline go back online. They are told.'}
        </p>
        {confirm === 'suspend' && (
          <label className="mt-4 block text-sm font-medium text-slate-700">
            Reason <span className="font-normal text-slate-400">(required, the member sees it)</span>
            <textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 300))} rows={2} placeholder="e.g. Repeated scam reports from buyers" className={field} />
          </label>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <Btn tone="ghost" onClick={() => { setConfirm(null); setNote(''); }}>Cancel</Btn>
          <Btn
            tone={confirm === 'suspend' ? 'danger' : 'primary'}
            busy={suspension.isPending}
            disabled={confirm === 'suspend' && note.trim().length < 5}
            onClick={() => (confirm === 'suspend' || confirm === 'unsuspend') && suspension.mutate(confirm)}
          >
            {confirm === 'suspend' ? 'Suspend' : 'Unsuspend'}
          </Btn>
        </div>
      </Dialog>

      <Dialog open={confirm === 'reset'} title="Reset their password?" onClose={() => setConfirm(null)}>
        <p className="text-sm text-slate-600">A new random password replaces the current one. You will see it once, so you can give it to the user. They are notified and can change it in Account settings.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Btn tone="ghost" onClick={() => setConfirm(null)}>Cancel</Btn>
          <Btn tone="primary" busy={reset.isPending} onClick={() => reset.mutate()}>Reset password</Btn>
        </div>
      </Dialog>

      <Dialog open={confirm === 'reset2fa'} title="Reset their two-step sign-in?" onClose={() => setConfirm(null)}>
        <p className="text-sm text-slate-600">Use this only when they have lost both their phone and their recovery codes, and you have confirmed it is really them. Their authenticator app and recovery codes stop working, and they can sign in with just their password until they set it up again.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Btn tone="ghost" onClick={() => setConfirm(null)}>Cancel</Btn>
          <Btn tone="danger" busy={reset2fa.isPending} onClick={() => reset2fa.mutate()}>Reset two-step sign-in</Btn>
        </div>
      </Dialog>

      <Dialog open={!!tempPassword} title="New password" onClose={() => setTempPassword(null)}>
        <p className="text-sm text-slate-600">Give this to {u?.email}. It is shown only now.</p>
        <div className="mt-3 flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2">
          <code className="flex-1 select-all font-mono text-sm text-slate-900">{tempPassword}</code>
          <Btn size="sm" onClick={() => tempPassword && navigator.clipboard?.writeText(tempPassword).then(() => setToast({ m: 'Copied' }))}><Copy className="h-3.5 w-3.5" /> Copy</Btn>
        </div>
        <div className="mt-5 flex justify-end"><Btn tone="primary" onClick={() => setTempPassword(null)}>Done</Btn></div>
      </Dialog>

      <Dialog open={confirm === 'delete'} title="Delete this account?" onClose={() => { setConfirm(null); setTyped(''); }}>
        <p className="text-sm text-slate-600">{u?.email} is permanently removed. Type <b>DELETE</b> to confirm.</p>
        <input value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="Type DELETE to confirm" className={field} autoComplete="off" />
        <div className="mt-5 flex justify-end gap-2">
          <Btn tone="ghost" onClick={() => { setConfirm(null); setTyped(''); }}>Cancel</Btn>
          <Btn tone="danger" busy={remove.isPending} disabled={typed !== 'DELETE'} onClick={() => remove.mutate()}>Delete account</Btn>
        </div>
      </Dialog>
      {toast && <Toast message={toast.m} tone={toast.tone} onDone={() => setToast(null)} />}
    </>
  );
}
