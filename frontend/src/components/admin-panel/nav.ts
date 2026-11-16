import { ClipboardList, Flag, LayoutDashboard, ListChecks, Radio, Server, Star, TrendingUp, Users } from 'lucide-react';

export const NAV = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/live', label: 'Live', icon: Radio },
  { href: '/analytics', label: 'Analytics', icon: TrendingUp },
  { href: '/reports', label: 'Reports', icon: Flag },
  { href: '/listings', label: 'Listings', icon: ListChecks },
  { href: '/users', label: 'Users', icon: Users },
  { href: '/reviews', label: 'Reviews', icon: Star },
  { href: '/audit', label: 'Audit log', icon: ClipboardList },
  { href: '/system', label: 'System', icon: Server },
] as const;
