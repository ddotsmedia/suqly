import { ClipboardList, CreditCard, Flag, LayoutDashboard, ListChecks, Megaphone, Radio, Scale, Server, Sparkles, Star, TrendingUp, Users } from 'lucide-react';

export type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: 'pendingReports' | 'pendingAppeals';
  adminOnly?: boolean;
};

export const NAV: NavItem[] = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/live', label: 'Live', icon: Radio },
  { href: '/analytics', label: 'Analytics', icon: TrendingUp },
  { href: '/reports', label: 'Reports', icon: Flag, badge: 'pendingReports' },
  { href: '/appeals', label: 'Appeals', icon: Scale, badge: 'pendingAppeals' },
  { href: '/listings', label: 'Listings', icon: ListChecks },
  { href: '/featured', label: 'Featured ads', icon: Sparkles },
  { href: '/users', label: 'Users', icon: Users },
  { href: '/reviews', label: 'Reviews', icon: Star },
  { href: '/announcements', label: 'Announcements', icon: Megaphone, adminOnly: true },
  { href: '/payments', label: 'Payments', icon: CreditCard, adminOnly: true },
  { href: '/audit', label: 'Audit log', icon: ClipboardList },
  { href: '/system', label: 'System', icon: Server },
];

export function navFor(role: string | undefined): NavItem[] {
  return NAV.filter((n) => !n.adminOnly || role === 'admin');
}
