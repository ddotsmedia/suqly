'use client';

import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, CircleAlert, Clock, Cpu, Database, RefreshCw, Server } from 'lucide-react';
import { adminFetch } from '@/lib/admin/api';
import { Btn, Card, ErrorNote, Loading, PageHeader, Stat } from '@/components/admin-panel/ui';

type System = {
  database: string; uptimeSeconds: number; node: string; environment: string; memoryMb: number;
  integrations: Record<'email' | 'sms' | 'webPush' | 'payments' | 'errorTracking', boolean>;
};

const INTEGRATIONS: { key: keyof System['integrations']; name: string; off: string }[] = [
  { key: 'email', name: 'Email (SendGrid)', off: 'Verification and saved-search emails are not sent. Set SENDGRID_API_KEY on the server.' },
  { key: 'sms', name: 'SMS (Twilio)', off: 'Phone sign-in codes are only logged, not texted. Set the TWILIO_* keys.' },
  { key: 'webPush', name: 'Browser push', off: 'Push alerts for new messages are off. Set VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY.' },
  { key: 'payments', name: 'Payments (Stripe)', off: 'Paid features are off. Set STRIPE_SECRET_KEY.' },
  { key: 'errorTracking', name: 'Error tracking (Sentry)', off: 'Server errors are not reported. Set SENTRY_DSN.' },
];

function uptime(s: number) {
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
}

export default function SystemPage() {
  const q = useQuery({ queryKey: ['admin', 'system'], queryFn: () => adminFetch<{ data: System }>('/admin/system').then((r) => r.data), refetchInterval: 30_000 });
  return (
    <>
      <PageHeader title="System" description="API health and which outside services are switched on." actions={<Btn onClick={() => q.refetch()} busy={q.isFetching}><RefreshCw className="h-4 w-4" /> Refresh</Btn>} />
      {q.isLoading && <Loading />}
      {q.error && <ErrorNote error={q.error} />}
      {q.data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <Stat label="Database" value={q.data.database === 'connected' ? 'Connected' : 'Error'} icon={Database} tone={q.data.database === 'connected' ? 'from-emerald-500 to-teal-500' : 'from-rose-500 to-red-500'} />
            <Stat label="API uptime" value={uptime(q.data.uptimeSeconds)} hint="Since the last deploy or restart" icon={Clock} />
            <Stat label="Memory" value={`${q.data.memoryMb} MB`} icon={Cpu} tone="from-sky-500 to-indigo-500" />
            <Stat label="Runtime" value={q.data.node} hint={q.data.environment} icon={Server} tone="from-slate-600 to-slate-800" />
          </div>
          <Card title="Integrations">
            <ul className="-my-2 divide-y divide-slate-100">
              {INTEGRATIONS.map((i) => (
                <li key={i.key} className="flex items-start gap-3 py-3">
                  {q.data.integrations[i.key] ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" aria-label="On" />
                  ) : (
                    <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" aria-label="Off" />
                  )}
                  <div>
                    <p className="text-sm font-medium text-slate-800">{i.name} <span className={`ml-1 text-xs ${q.data.integrations[i.key] ? 'text-emerald-600' : 'text-amber-600'}`}>{q.data.integrations[i.key] ? 'On' : 'Off'}</span></p>
                    {!q.data.integrations[i.key] && <p className="text-xs text-slate-500">{i.off}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </>
  );
}
