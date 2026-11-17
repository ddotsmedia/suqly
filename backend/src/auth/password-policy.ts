// One password rule for register, reset and change, so a password accepted in one place is
// never refused in another. Length matters most; on top of that we refuse passwords that are
// on every leaked-password list or that are just the person's own email, phone or name.

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

// Passwords that meet the length rule but are tried first by every credential-stuffing tool.
const COMMON = new Set([
  '12345678', '123456789', '1234567890', '0123456789', '11111111', '00000000', '12341234', '87654321',
  'password', 'password1', 'password12', 'password123', 'passw0rd', 'p@ssw0rd', 'p@ssword', 'pa$$word',
  'qwertyui', 'qwerty123', 'qwertyuiop', '1q2w3e4r', '1qaz2wsx', 'asdfghjk', 'zxcvbnm1', 'abcd1234',
  'abc12345', 'abcdefgh', 'iloveyou', 'sunshine', 'football', 'baseball', 'princess', 'welcome1',
  'welcome123', 'letmein1', 'trustno1', 'superman', 'whatever', 'starwars', 'computer', 'internet',
  'suqly123', 'suqly1234', 'suqlysuqly', 'dubai123', 'dubai1234', 'uae12345', 'emirates', 'admin123',
  'administrator', 'changeme', 'test1234', 'testtest', 'mypassword', 'secret123', 'football1',
]);

export type PasswordContext = { email?: string | null; phone?: string | null; name?: string | null };

// Returns a message to show the user, or null when the password is fine.
export function passwordProblem(password: unknown, ctx: PasswordContext = {}): string | null {
  if (typeof password !== 'string' || password.length < PASSWORD_MIN) {
    return `Password must be at least ${PASSWORD_MIN} characters.`;
  }
  if (password.length > PASSWORD_MAX) return `Password must be at most ${PASSWORD_MAX} characters.`;
  const lower = password.toLowerCase();
  if (COMMON.has(lower) || /^(.)\1+$/.test(password) || /^(0123456789|1234567890|9876543210)/.test(password)) {
    return 'This password is too easy to guess. Try a few words together, like "blue camel sunset".';
  }
  const local = (ctx.email ?? '').toLowerCase().split('@')[0];
  if (local.length >= 4 && lower.includes(local)) return "Don't use your email in your password.";
  const digits = (ctx.phone ?? '').replace(/\D/g, '');
  const phoneTail = digits.slice(-7);
  if (phoneTail.length === 7 && password.replace(/\D/g, '').includes(phoneTail)) {
    return "Don't use your mobile number in your password.";
  }
  const name = (ctx.name ?? '').toLowerCase().replace(/\s+/g, '');
  if (name.length >= 4 && lower.replace(/\s+/g, '') === name) return "Don't use your name as your password.";
  return null;
}

// Display names: 2–100 characters with at least one letter, no links or email addresses (spam),
// no control characters. Returns the cleaned name or throws a message.
export function cleanName(input: unknown): { name: string } | { problem: string } {
  const name = String(input ?? '')
    // Control characters, zero-width and bidi-override characters (used to disguise names).
    // eslint-disable-next-line no-control-regex -- stripping them is the point
    .replace(new RegExp('[\\u0000-\\u001f\\u007f\\u200b-\\u200f\\u202a-\\u202e\\u2066-\\u2069]', 'g'), '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!name) return { problem: 'Name is required' };
  if (name.length < 2) return { problem: 'Name must be at least 2 characters' };
  if (name.length > 100) return { problem: 'Name must be at most 100 characters' };
  if (!/\p{L}/u.test(name)) return { problem: 'Enter your name using letters' };
  if (/https?:|www\.|@|\.(com|net|ae|org|io)\b/i.test(name)) return { problem: "Your name can't contain a link or an email address" };
  return { name };
}

// Accounts created by phone code get a placeholder address; it is not a real inbox.
export const PLACEHOLDER_EMAIL_DOMAIN = '@suqly.local';
export const isPlaceholderEmail = (email: string | null | undefined) => !email || email.toLowerCase().endsWith(PLACEHOLDER_EMAIL_DOMAIN);
export const NO_PASSWORD_HASH = 'otp-auth';
export const hasRealPassword = (hash: string | null | undefined) => !!hash && hash !== NO_PASSWORD_HASH;
