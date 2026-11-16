import { ClipboardList, Flag, LayoutDashboard, ListChecks, Server, Star, Users } from 'lucide-react';

export const NAV = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/reports', label: 'Reports', icon: Flag },
  { href: '/listings', label: 'Listings', icon: ListChecks },
  { href: '/users', label: 'Users', icon: Users },
  { href: '/reviews', label: 'Reviews', icon: Star },
  { href: '/audit', label: 'Audit log', icon: ClipboardList },
  { href: '/system', label: 'System', icon: Server },
] as const;
