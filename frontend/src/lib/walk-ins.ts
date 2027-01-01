// Calendar links for a walk-in interview: an all-day event on the interview date.
export type WalkInEvent = { id: number; title: string; date: string; time?: string; place?: string; url: string };

const compact = (ymd: string) => ymd.replace(/-/g, '');
function nextDay(ymd: string): string {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
const details = (e: WalkInEvent) => [e.time && `Time: ${e.time}`, e.url].filter(Boolean).join('\n');

export function googleCalendarUrl(e: WalkInEvent): string {
  const q = new URLSearchParams({ action: 'TEMPLATE', text: `Walk-in: ${e.title}`, dates: `${compact(e.date)}/${compact(nextDay(e.date))}`, details: details(e) });
  if (e.place) q.set('location', e.place);
  return `https://calendar.google.com/calendar/render?${q}`;
}

// Text in .ics files escapes backslash, semicolon, comma and newlines.
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/\r?\n/g, '\\n');

export function icsFile(e: WalkInEvent, now = new Date()): string {
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Suqly//Walk-ins//EN', 'BEGIN:VEVENT',
    `UID:walkin-${e.id}-${compact(e.date)}@suqly.com`,
    `DTSTAMP:${now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')}`,
    `DTSTART;VALUE=DATE:${compact(e.date)}`,
    `DTEND;VALUE=DATE:${compact(nextDay(e.date))}`,
    `SUMMARY:${esc(`Walk-in: ${e.title}`)}`,
    ...(e.place ? [`LOCATION:${esc(e.place)}`] : []),
    `DESCRIPTION:${esc(details(e))}`,
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}
