// Client-side checks for the account settings form; the API enforces the same rules.
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

export function passwordProblem(newPassword: string, confirm: string, current?: string, ctx: PasswordContext = {}): string | null {
  if (current !== undefined && !current) return 'Enter your current password.';
  const weak = passwordPolicyProblem(newPassword, ctx);
  if (weak) return weak;
  if (newPassword !== confirm) return 'The two new passwords do not match.';
  if (current !== undefined && current === newPassword) return 'Choose a password different from the current one.';
  return null;
}

// Mirrors the API's password policy (backend/src/auth/password-policy.ts) so people see the
// problem as they type instead of after submitting.
const COMMON = new Set([
  '12345678', '123456789', '1234567890', '0123456789', '11111111', '00000000', '12341234', '87654321',
  'password', 'password1', 'password12', 'password123', 'passw0rd', 'p@ssw0rd', 'p@ssword', 'pa$$word',
  'qwertyui', 'qwerty123', 'qwertyuiop', '1q2w3e4r', '1qaz2wsx', 'asdfghjk', 'zxcvbnm1', 'abcd1234',
  'abc12345', 'abcdefgh', 'iloveyou', 'sunshine', 'football', 'baseball', 'princess', 'welcome1',
  'welcome123', 'letmein1', 'trustno1', 'superman', 'whatever', 'starwars', 'computer', 'internet',
  'suqly123', 'suqly1234', 'suqlysuqly', 'dubai123', 'dubai1234', 'uae12345', 'emirates', 'admin123',
  'administrator', 'changeme', 'test1234', 'testtest', 'mypassword', 'secret123', 'football1',
]);

export type PasswordContext = { email?: string; phone?: string; name?: string };

export function passwordPolicyProblem(password: string, ctx: PasswordContext = {}): string | null {
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (password.length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters.`;
  const lower = password.toLowerCase();
  if (COMMON.has(lower) || /^(.)\1+$/.test(password) || /^(0123456789|1234567890|9876543210)/.test(password)) {
    return 'Too easy to guess. Try a few words together, like "blue camel sunset".';
  }
  const local = (ctx.email ?? '').toLowerCase().split('@')[0];
  if (local.length >= 4 && lower.includes(local)) return "Don't use your email in your password.";
  const tail = (ctx.phone ?? '').replace(/\D/g, '').slice(-7);
  if (tail.length === 7 && password.replace(/\D/g, '').includes(tail)) return "Don't use your mobile number in your password.";
  const name = (ctx.name ?? '').toLowerCase().replace(/\s+/g, '');
  if (name.length >= 4 && lower.replace(/\s+/g, '') === name) return "Don't use your name as your password.";
  return null;
}

// 0–4 for the strength bar. Length and variety; the policy above decides what is refused.
export function passwordScore(password: string, ctx: PasswordContext = {}): number {
  if (!password) return 0;
  if (passwordPolicyProblem(password, ctx)) return password.length >= PASSWORD_MIN ? 1 : 0;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(password)).length;
  let score = 2;
  if (password.length >= 12 || kinds >= 3) score = 3;
  if (password.length >= 16 || (password.length >= 12 && kinds >= 3)) score = 4;
  return score;
}

export const NAME_PROBLEM = (raw: string): string | null => {
  const name = raw.replace(/\s+/g, ' ').trim();
  if (!name) return 'Enter your full name';
  if (name.length < 2) return 'Name must be at least 2 characters';
  if (name.length > 100) return 'Name must be at most 100 characters';
  if (!/\p{L}/u.test(name)) return 'Enter your name using letters';
  if (/https?:|www\.|@|\.(com|net|ae|org|io)\b/i.test(name)) return "Your name can't contain a link or an email address";
  return null;
};

// Accounts made by phone code carry a placeholder address that is not a real inbox.
export const isPlaceholderEmail = (email?: string | null) => !email || email.toLowerCase().endsWith('@suqly.local');
