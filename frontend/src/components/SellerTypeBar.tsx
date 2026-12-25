'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { apiCall } from '@/lib/api';
import AccountTypePicker, { type SellerType } from './AccountTypePicker';

type LicenceStatus = 'none' | 'pending' | 'approved' | 'rejected';

// Top of the post-ad form: who the seller is posting as, with the trade-licence rule.
// Business sellers without a licence on file see an upload prompt and cannot post (the API enforces it too).
export default function SellerTypeBar({ onBlocked }: { onBlocked: (blocked: boolean) => void }) {
  const [me, setMe] = useState<{ id: number; sellerType: SellerType; licenceStatus: LicenceStatus } | null>(null);
  const [editing, setEditing] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    apiCall('/users/me')
      .then((r) => setMe({ id: r.data.id, sellerType: r.data.sellerType || 'individual', licenceStatus: r.data.licenceStatus || 'none' }))
      .catch(() => {});
  }, []);

  const blocked = !!me && me.sellerType === 'business' && (me.licenceStatus === 'none' || me.licenceStatus === 'rejected');
  useEffect(() => onBlocked(blocked), [blocked, onBlocked]);

  if (!me) return null;

  const change = async (t: SellerType) => {
    const old = me.sellerType;
    setMe({ ...me, sellerType: t });
    setErr('');
    try {
      await apiCall(`/users/${me.id}`, { method: 'PUT', body: JSON.stringify({ sellerType: t }) });
      setEditing(false);
    } catch (e) {
      setMe({ ...me, sellerType: old });
      setErr((e as Error).message || 'Could not save. Please try again.');
    }
  };

  const label = { individual: 'Individual (my own items)', business: 'Business', employer: 'Employer' }[me.sellerType];
  return (
    <div className="mb-5 rounded-2xl bg-gray-50 p-4 ring-1 ring-gray-200">
      {editing ? (
        <AccountTypePicker value={me.sellerType} onChange={change} />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="text-gray-700">Posting as <b className="text-gray-900">{label}</b></span>
          <button type="button" onClick={() => setEditing(true)} className="font-semibold text-indigo-600 hover:underline">Change</button>
        </div>
      )}
      {err && <p role="alert" className="mt-2 text-sm text-red-600">{err}</p>}
      {!editing && (
        <p className="mt-2 text-xs text-gray-600">
          Selling as a shop, dealer, agent or company? Choose <b>Business</b>: a valid UAE trade licence is required.{' '}
          <Link href="/terms#trade-licence" target="_blank" className="font-semibold text-blue-700 underline">Rules</Link>
        </p>
      )}
      {me.sellerType === 'business' && (
        blocked ? (
          <div role="alert" className="mt-3 flex items-start gap-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">{me.licenceStatus === 'rejected' ? 'Your trade licence was not approved.' : 'Upload your trade licence to post.'}</p>
              <p className="mt-0.5">Business sellers must have a valid UAE trade licence on Suqly before posting ads.</p>
              <Link href={`/account/employer?type=business&next=${encodeURIComponent('/sell/new')}`} className="mt-2 inline-block rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-700">
                Upload trade licence
              </Link>
            </div>
          </div>
        ) : (
          <p className="mt-3 flex items-center gap-2 text-sm text-emerald-800">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            {me.licenceStatus === 'approved' ? 'Trade licence verified.' : 'Trade licence uploaded; our team is checking it.'}
          </p>
        )
      )}
    </div>
  );
}
