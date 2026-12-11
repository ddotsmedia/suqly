import type { Metadata } from 'next';
import { headers } from 'next/headers';
import AdminShell from '@/components/admin-panel/AdminShell';
import { isAdminHost } from '@/lib/admin/host';

export const metadata: Metadata = {
  title: { absolute: 'Suqly Admin', template: '%s · Suqly Admin' },
  robots: { index: false, follow: false, nocache: true },
  // iOS turned phone numbers and emails into links, which made rows hard to tap.
  formatDetection: { telephone: false, email: false, address: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? '';
  // On admin.suqly.com links are "/users"; on localhost they keep the "/admin" prefix.
  const base = isAdminHost(host, process.env.ADMIN_HOST) ? '' : '/admin';
  return <AdminShell base={base}>{children}</AdminShell>;
}
