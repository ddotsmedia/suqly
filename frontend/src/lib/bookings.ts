export const SLOTS: Record<string, string> = {
  morning: 'Morning (8am to 12pm)',
  afternoon: 'Afternoon (12pm to 5pm)',
  evening: 'Evening (5pm to 9pm)',
};

export const BOOKING_STATUS: Record<string, { label: string; tone: string }> = {
  requested: { label: 'Waiting for reply', tone: 'bg-amber-100 text-amber-800' },
  accepted: { label: 'Confirmed', tone: 'bg-emerald-100 text-emerald-800' },
  declined: { label: 'Declined', tone: 'bg-rose-100 text-rose-800' },
  cancelled: { label: 'Cancelled', tone: 'bg-gray-100 text-gray-500' },
  completed: { label: 'Done', tone: 'bg-sky-100 text-sky-800' },
};

// Today in Dubai (UTC+4), YYYY-MM-DD, plus n days; matches the server's check.
export function dubaiDay(plusDays = 0) {
  return new Date(Date.now() + 4 * 3600_000 + plusDays * 86_400_000).toISOString().slice(0, 10);
}

export const prettyDay = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
