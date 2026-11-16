// One canonical form for phone numbers (E.164, e.g. +971501234567) so the same number typed
// as "050 123 4567", "+971 50 123 4567" or "00971501234567" is one account, not three.

const ARABIC_DIGITS = /[٠-٩]/g; // ٠-٩
const PERSIAN_DIGITS = /[۰-۹]/g; // ۰-۹

export function toAsciiDigits(input: string): string {
  return input
    .replace(ARABIC_DIGITS, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(PERSIAN_DIGITS, (d) => String(d.charCodeAt(0) - 0x06f0));
}

// Returns +<country><number>, or null when it is not a plausible phone number.
// Local UAE numbers ("05x…", "04…") get +971; anything else must carry its country code.
export function normalizePhone(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const raw = toAsciiDigits(input).trim();
  if (!/^[+\d\s().-]+$/.test(raw)) return null;
  let digits = raw.replace(/\D/g, '');
  if (raw.startsWith('+')) {
    // already international
  } else if (digits.startsWith('00')) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0')) {
    digits = '971' + digits.slice(1);
  } else if (/^5\d{8}$/.test(digits)) {
    digits = '971' + digits; // "50 123 4567" without the leading 0
  }
  if (digits.startsWith('9710')) digits = '971' + digits.slice(4); // "+971 050…"
  if (digits.length < 8 || digits.length > 15) return null;
  if (digits.startsWith('971') && !/^971\d{8,9}$/.test(digits)) return null;
  return `+${digits}`;
}

// Digit strings an older, un-normalised row may hold for this number ("971501234567", "0501234567").
export function legacyPhoneDigits(normalized: string): string[] {
  const digits = normalized.replace(/\D/g, '');
  const out = [digits];
  if (digits.startsWith('971')) out.push('0' + digits.slice(3));
  return out;
}

// Readable form for messages: +971 50 123 4567 for UAE mobiles, the E.164 string otherwise.
export function formatPhone(normalized: string): string {
  const m = /^\+971(5\d)(\d{3})(\d{4})$/.exec(normalized);
  return m ? `+971 ${m[1]} ${m[2]} ${m[3]}` : normalized;
}
