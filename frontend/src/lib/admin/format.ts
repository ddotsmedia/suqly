// Display helpers for the admin panel.

export const nf = new Intl.NumberFormat('en-AE');

export function money(amount: unknown, currency = 'AED'): string {
  const n = Number(amount);
  return Number.isFinite(n) ? `${currency} ${nf.format(Math.round(n))}` : '—';
}

export function when(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function ago(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return '—';
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d < 30 ? `${d} d ago` : when(iso).slice(0, 11);
}

export function label(key: string | null | undefined): string {
  if (!key) return 'Unknown';
  const map: Record<string, string> = { abudhabi: 'Abu Dhabi', rak: 'Ras Al Khaimah', uaq: 'Umm Al Quwain', al_ain: 'Al Ain', on_hold: 'On hold', pending_review: 'Pending review' };
  return map[key] ?? key.replace(/[_-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export const STATUS_TONE: Record<string, string> = {
  active: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  reserved: 'bg-violet-50 text-violet-700 ring-violet-200',
  paused: 'bg-amber-50 text-amber-700 ring-amber-200',
  on_hold: 'bg-rose-50 text-rose-700 ring-rose-200',
  pending_review: 'bg-sky-50 text-sky-700 ring-sky-200',
  draft: 'bg-slate-100 text-slate-600 ring-slate-200',
  sold: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  expired: 'bg-slate-100 text-slate-500 ring-slate-200',
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 ring-rose-200',
  admin: 'bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-200',
  moderator: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  buyer: 'bg-slate-100 text-slate-600 ring-slate-200',
  seller: 'bg-teal-50 text-teal-700 ring-teal-200',
  merchant: 'bg-cyan-50 text-cyan-700 ring-cyan-200',
};

// CSV for the export buttons. Quotes every cell and neutralises spreadsheet formulas.
export function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return '';
  const cols = Object.keys(rows[0]);
  const cell = (v: unknown) => {
    let s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v as string | number | boolean);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  return [cols.map(cell).join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\r\n');
}

export function downloadCsv(name: string, rows: Record<string, unknown>[]) {
  const blob = new Blob(['﻿' + toCsv(rows)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
