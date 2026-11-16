// Client-side checks for the account settings form; the API enforces the same rules.
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

export function passwordProblem(newPassword: string, confirm: string, current?: string): string | null {
  if (current !== undefined && !current) return 'Enter your current password.';
  if (newPassword.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (newPassword.length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters.`;
  if (newPassword !== confirm) return 'The two new passwords do not match.';
  if (current !== undefined && current === newPassword) return 'Choose a password different from the current one.';
  return null;
}
