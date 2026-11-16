import { ago, label, money, toCsv } from '../admin/format';

describe('admin format helpers', () => {
  it('formats money and labels', () => {
    expect(money(1234.6)).toBe('AED 1,235');
    expect(money('x')).toBe('—');
    expect(label('abudhabi')).toBe('Abu Dhabi');
    expect(label('pending_review')).toBe('Pending review');
    expect(label('motors')).toBe('Motors');
  });

  it('says how long ago', () => {
    const now = Date.parse('2026-11-16T12:00:00Z');
    expect(ago('2026-11-16T11:59:30Z', now)).toBe('just now');
    expect(ago('2026-11-16T11:00:00Z', now)).toBe('1 h ago');
    expect(ago('2026-11-14T12:00:00Z', now)).toBe('2 d ago');
  });

  it('builds CSV that is safe to open in a spreadsheet', () => {
    const csv = toCsv([{ name: 'A "B"', note: '=HYPERLINK("x")' }]);
    expect(csv).toBe('"name","note"\r\n"A ""B""","\'=HYPERLINK(""x"")"');
  });
});
