'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { BadgeCheck } from 'lucide-react';
import { API_URL } from '@/lib/site';

// "Verified employer" on a job ad, linking to the company page.
export default function VerifiedEmployer({ userId }: { userId: number }) {
  const [company, setCompany] = useState<{ slug: string; companyName: string } | null>(null);
  useEffect(() => {
    fetch(`${API_URL}/employers/by-user/${userId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setCompany(j?.data ?? null))
      .catch(() => setCompany(null));
  }, [userId]);
  return (
    <div className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900 ring-1 ring-emerald-200">
      <p className="flex items-center gap-1.5 font-semibold"><BadgeCheck className="h-4 w-4" aria-hidden="true" /> Verified employer</p>
      <p className="mt-0.5 text-xs text-emerald-800">Suqly checked this company&apos;s UAE trade licence.</p>
      {company && <Link href={`/companies/${company.slug}`} className="mt-1 inline-block text-xs font-semibold underline">{company.companyName}: all open jobs</Link>}
    </div>
  );
}
