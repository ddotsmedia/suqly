import { sameSiteSrc, wrapLines } from '../share-card';
import { googleCalendarUrl, icsFile } from '../walk-ins';

const measure = (s: string) => s.length * 10;
const event = { id: 4, title: 'Drivers, Dubai', date: '2027-01-31', time: '9am', place: 'Al Quoz; Gate 2', url: 'https://suqly.com/listings/4' };

describe('share card text', () => {
  it('wraps and cuts long titles', () => {
    expect(wrapLines(measure, 'one two three', 80, 2)).toEqual(['one two', 'three']);
    expect(wrapLines(measure, 'one two three four five', 80, 2)).toEqual(['one two', 'three…']);
    expect(wrapLines(measure, 'x'.repeat(20), 80, 2)[0]).toBe(`${'x'.repeat(7)}…`);
  });
});

describe('share card photo', () => {
  it('loads own photos directly and others through the proxy', () => {
    expect(sameSiteSrc('https://suqly.com/api/uploads/a.webp', 'https://suqly.com')).toBe('https://suqly.com/api/uploads/a.webp');
    expect(sameSiteSrc('https://x.r2.dev/a.webp', 'https://suqly.com')).toBe('/_next/image?url=https%3A%2F%2Fx.r2.dev%2Fa.webp&w=1080&q=75');
  });
});

describe('walk-in calendar', () => {
  it('makes an all-day event ending the next day', () => {
    const ics = icsFile(event, new Date('2027-01-01T00:00:00Z'));
    expect(ics).toContain('DTSTART;VALUE=DATE:20270131\r\nDTEND;VALUE=DATE:20270201');
    expect(ics).toContain('LOCATION:Al Quoz\\; Gate 2');
    expect(googleCalendarUrl(event)).toContain('dates=20270131%2F20270201');
  });
});
