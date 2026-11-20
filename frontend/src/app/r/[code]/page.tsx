'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';

// Invite link: remember who invited this visitor, then send them to sign-up.
export default function InviteLanding() {
  const { code } = useParams<{ code: string }>();
  const router = useRouter();
  useEffect(() => {
    if (/^s[0-9a-z]{2,12}$/.test(code ?? '')) {
      try { localStorage.setItem('suqly_ref', code); } catch { /* private mode */ }
    }
    router.replace('/auth?tab=register');
  }, [code, router]);
  return <p className="p-8 text-center text-gray-600">Opening Suqly…</p>;
}
