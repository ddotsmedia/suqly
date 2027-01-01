import { BadgeCheck, BadgeDollarSign, Building2, ClipboardList, CreditCard, Flag, House, LayoutDashboard, Lightbulb, ListChecks, Megaphone, Radio, Repeat, Scale, Server, Share2, ShieldAlert, Sparkles, Star, TrendingUp, Users, UserX, Link2 } from 'lucide-react';

export type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: 'pendingApprovals' | 'pendingReports' | 'pendingAppeals' | 'userReports';
  adminOnly?: boolean;
  section: 'Monitor' | 'Moderate' | 'Manage' | 'System';
};

export const NAV: NavItem[] = [
  { href: '/', label: 'Overview', icon: LayoutDashboard, section: 'Monitor' },
  { href: '/live', label: 'Live', icon: Radio, section: 'Monitor' },
  { href: '/analytics', label: 'Analytics', icon: TrendingUp, section: 'Monitor' },
  { href: '/insights', label: 'Insights', icon: Lightbulb, section: 'Monitor' },
  { href: '/cohorts', label: 'Retention', icon: Repeat, section: 'Monitor' },
  { href: '/pricing', label: 'Pricing', icon: BadgeDollarSign, section: 'Monitor' },
  { href: '/approvals', label: 'Approvals', icon: BadgeCheck, badge: 'pendingApprovals', section: 'Moderate' },
  { href: '/reports', label: 'Reports', icon: Flag, badge: 'pendingReports', section: 'Moderate' },
  { href: '/appeals', label: 'Appeals', icon: Scale, badge: 'pendingAppeals', section: 'Moderate' },
  { href: '/user-reports', label: 'Reported people', icon: UserX, badge: 'userReports', section: 'Moderate' },
  { href: '/quality', label: 'Ad quality', icon: ShieldAlert, section: 'Moderate' },
  { href: '/reviews', label: 'Reviews', icon: Star, section: 'Moderate' },
  { href: '/employers', label: 'Employers', icon: Building2, section: 'Moderate' },
  { href: '/listings', label: 'Listings', icon: ListChecks, section: 'Manage' },
  { href: '/featured', label: 'Featured ads', icon: Sparkles, section: 'Manage' },
  { href: '/users', label: 'Users', icon: Users, section: 'Manage' },
  { href: '/homepage', label: 'Homepage', icon: House, adminOnly: true, section: 'Manage' },
  { href: '/digest', label: 'WhatsApp digest', icon: Share2, section: 'Manage' },
  { href: '/links', label: 'Group links', icon: Link2, section: 'Manage' },
  { href: '/announcements', label: 'Announcements', icon: Megaphone, adminOnly: true, section: 'Manage' },
  { href: '/payments', label: 'Payments', icon: CreditCard, adminOnly: true, section: 'Manage' },
  { href: '/audit', label: 'Audit log', icon: ClipboardList, section: 'System' },
  { href: '/system', label: 'System', icon: Server, section: 'System' },
];

export function navFor(role: string | undefined): NavItem[] {
  return NAV.filter((n) => !n.adminOnly || role === 'admin');
}
