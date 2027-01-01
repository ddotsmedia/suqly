'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { BadgeCheck, Bell, Bookmark, BriefcaseBusiness, Building2, CalendarDays, ChevronDown, ClipboardList, FileUser, HandCoins, Heart, LineChart, LogOut, Megaphone, MessageCircle, Search, Settings, Store, UserRound, PlaneTakeoff } from 'lucide-react';
import { apiCall } from '@/lib/api';
import { currentUserId } from '@/lib/messagesSocket';

type Item = { href: string; label: string; icon: typeof UserRound };

// Everything a signed-in person manages, in the order people look for it.
export function accountLinks(userId: number | null): Item[][] {
  return [
    [
      { href: '/seller/dashboard', label: 'My ads', icon: Megaphone },
      { href: '/profile', label: 'My profile', icon: UserRound },
      ...(userId ? [{ href: `/sellers/${userId}`, label: 'My public profile', icon: Store }] : []),
      { href: '/seller/verification', label: 'Get verified', icon: BadgeCheck },
    ],
    [
      { href: '/messages', label: 'Chats', icon: MessageCircle },
      { href: '/wishlist', label: 'Favorites', icon: Heart },
      { href: '/saved-searches', label: 'My searches', icon: Search },
      { href: '/offers', label: 'My offers', icon: HandCoins },
      { href: '/recently-viewed', label: 'Recently viewed', icon: Bookmark },
      { href: '/notifications', label: 'Notifications', icon: Bell },
    ],
    [
      { href: '/account/applications', label: 'My job applications', icon: BriefcaseBusiness },
      { href: '/account/job-profile', label: 'My job profile', icon: FileUser },
      { href: '/account/employer', label: 'Company profile', icon: Building2 },
      { href: '/account/bookings', label: 'My bookings', icon: CalendarDays },
      { href: '/account/leaving-sale', label: 'Leaving UAE sale', icon: PlaneTakeoff },
    ],
    [
      { href: '/seller/performance', label: 'Ad performance', icon: ClipboardList },
      { href: '/price-guide', label: 'Price guide', icon: LineChart },
      { href: '/account', label: 'Account settings', icon: Settings },
    ],
  ];
}

// Sign out on this device: tell the server (best effort), forget the token, go home.
export function useSignOut() {
  const router = useRouter();
  return async () => {
    try {
      await apiCall('/auth/logout', { method: 'POST' });
    } catch {
      /* the token is removed below either way */
    }
    try {
      localStorage.removeItem('auth_token');
    } catch {
      /* storage blocked */
    }
    router.push('/');
    router.refresh();
    window.dispatchEvent(new Event('suqly:signed-out'));
  };
}

// Desktop: "My account" opens a menu of everything the person manages, plus Sign out.
export default function AccountMenu() {
  const [open, setOpen] = useState(false);
  const [userId, setUserId] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const signOut = useSignOut();

  useEffect(() => setUserId(currentUserId()), []);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-controls="account-menu"
        className="inline-flex h-11 items-center gap-1.5 rounded-lg border-2 border-blue-600 px-3 sm:px-4 text-sm font-semibold text-blue-600 hover:bg-blue-50"
      >
        <UserRound className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">My account</span>
        <span className="sr-only sm:hidden">My account</span>
        <ChevronDown className={`hidden h-4 w-4 transition sm:block ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <nav
          id="account-menu"
          aria-label="My account"
          className="absolute right-0 top-full z-50 mt-2 max-h-[80vh] w-64 overflow-y-auto rounded-xl border border-gray-200 bg-white py-1 shadow-card"
        >
          {accountLinks(userId).map((group, i) => (
            <ul key={i} className={i ? 'border-t border-gray-100 py-1' : 'py-1'}>
              {group.map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link href={href} onClick={() => setOpen(false)} className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700">
                    <Icon className="h-4 w-4 text-gray-400" aria-hidden="true" /> {label}
                  </Link>
                </li>
              ))}
            </ul>
          ))}
          <div className="border-t border-gray-100 py-1">
            <button type="button" onClick={signOut} className="flex w-full items-center gap-3 px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50">
              <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
