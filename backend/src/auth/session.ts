import * as crypto from 'crypto';

export const DEV_JWT_SECRET = 'suqly-super-secret-key-dev-only';
export const JWT_SECRET = () => process.env.JWT_SECRET || DEV_JWT_SECRET;

/** Why the signing secret is unsafe for production, or null. Anyone who knows the dev value can forge sessions. */
export function jwtSecretProblem(secret = process.env.JWT_SECRET): string | null {
  if (!secret) return 'JWT_SECRET is not set, so the public dev secret is in use';
  if (secret === DEV_JWT_SECRET) return 'JWT_SECRET equals the public dev secret';
  if (secret.length < 32) return 'JWT_SECRET is shorter than 32 characters';
  return null;
}
export const JWT_OPTIONS = () => ({ secret: JWT_SECRET(), signOptions: { expiresIn: '7d' as const } });

// A short fingerprint of the stored password hash. Every token carries it, and the JWT strategy
// compares it with the current hash, so changing or resetting a password signs out every other
// device without a sessions table. It reveals nothing about the hash (keyed, truncated).
export function passwordVersion(passwordHash: string | null | undefined): string {
  return crypto.createHmac('sha256', JWT_SECRET()).update(passwordHash ?? '').digest('base64url').slice(0, 12);
}

// `mfa: true` marks a session that passed two-step sign-in. Staff who turned it on keep their
// staff rights only on such sessions (see JwtStrategy); elsewhere they are ordinary users.
export function sessionPayload(
  user: { id: number; email: string; phone: string | null; role: string; passwordHash?: string | null },
  opts: { mfa?: boolean } = {},
) {
  return {
    sub: user.id,
    email: user.email,
    phone: user.phone,
    role: user.role,
    pv: passwordVersion(user.passwordHash),
    ...(opts.mfa ? { mfa: true } : {}),
  };
}

// Password-reset links are JWTs with their own purpose and the same fingerprint, so a link
// stops working the moment the password changes (single use) and cannot be used as a session.
export const RESET_PURPOSE = 'pwreset';
export const RESET_TTL = '1h';
