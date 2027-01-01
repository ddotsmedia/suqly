'use client';

import { googleCalendarUrl, icsFile, type WalkInEvent } from '@/lib/walk-ins';

export default function AddToCalendar({ event }: { event: WalkInEvent }) {
  function download() {
    const href = URL.createObjectURL(new Blob([icsFile(event)], { type: 'text/calendar' }));
    const a = document.createElement('a');
    a.href = href;
    a.download = `walk-in-${event.id}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }
  const cls = 'rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50';
  return (
    <div className="flex flex-wrap gap-2">
      <a href={googleCalendarUrl(event)} target="_blank" rel="noopener noreferrer" className={cls}>Google Calendar</a>
      <button type="button" onClick={download} className={cls}>Phone calendar</button>
    </div>
  );
}
