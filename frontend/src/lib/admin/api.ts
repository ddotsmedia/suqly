'use client';

// Admin API client. The admin token is kept apart from the shoppers' `auth_token`:
// sessionStorage by default, localStorage only when "Keep me signed in" is ticked.

const API = process.env.NEXT_PUBLIC_API_URL;
const KEY = 'suqly_admin_token';

export class AdminApiError extends Error {
  constructor(message: string, public status: number, public mfaRequired = false) {
    super(message);
  }
}

export function getAdminToken(): string | null {
  try {
    return sessionStorage.getItem(KEY) ?? localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setAdminToken(token: string, remember: boolean) {
  try {
    clearAdminToken();
    (remember ? localStorage : sessionStorage).setItem(KEY, token);
  } catch {
    /* storage blocked: the session lasts until reload */
  }
}

// Swap in a fresh token where the old one was kept (after a password change signs out old tokens).
export function replaceAdminToken(token: string) {
  let remember = false;
  try {
    remember = !sessionStorage.getItem(KEY) && !!localStorage.getItem(KEY);
  } catch {
    /* ignore */
  }
  setAdminToken(token, remember);
}

export function clearAdminToken() {
  try {
    sessionStorage.removeItem(KEY);
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export async function adminFetch<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAdminToken();
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const message = body?.error ?? body?.message;
    throw new AdminApiError(typeof message === 'string' ? message : `Request failed (${res.status})`, res.status);
  }
  return body as T;
}

// `code` is the 6-digit authenticator code (or a recovery code) when two-step sign-in is on.
export async function adminLogin(email: string, password: string, code?: string): Promise<{ token: string; user: { id: number; email: string; displayName?: string; role: string } }> {
  const res = await fetch(`${API}/auth/login-admin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: email.trim(), password, ...(code ? { code: code.trim() } : {}) }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const message = body?.error ?? body?.message;
    throw new AdminApiError(
      res.status === 429 ? 'Too many attempts. Wait a minute and try again.' : typeof message === 'string' ? message : 'Sign-in failed',
      res.status,
      !!body?.mfaRequired,
    );
  }
  return body;
}

export type Paged<T> = { success: boolean; data: T[]; total: number; page: number; limit: number; pages: number };

export function qs(params: Record<string, string | number | undefined | null>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : '';
}

// Opens a private file (e.g. a trade licence) in a new tab using the admin token.
export async function adminOpenFile(path: string) {
  const token = getAdminToken();
  const res = await fetch(`${API}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) throw new AdminApiError(`Could not open the file (${res.status})`, res.status);
  const url = URL.createObjectURL(await res.blob());
  window.open(url, '_blank', 'noopener');
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
