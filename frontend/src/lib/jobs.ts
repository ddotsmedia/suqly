import { ApiError } from './api';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export const VISA_STATUSES: Record<string, string> = {
  own_visa: 'Own visa (residence)',
  visit_visa: 'Visit visa',
  need_sponsorship: 'Needs visa sponsorship',
  uae_national: 'UAE national',
  other: 'Other',
};

export const APPLICATION_STATUS: Record<string, { label: string; tone: string }> = {
  submitted: { label: 'Sent', tone: 'bg-gray-100 text-gray-700' },
  viewed: { label: 'Viewed by employer', tone: 'bg-sky-100 text-sky-800' },
  shortlisted: { label: 'Shortlisted', tone: 'bg-emerald-100 text-emerald-800' },
  interview: { label: 'Interview', tone: 'bg-violet-100 text-violet-800' },
  offer: { label: 'Offer made', tone: 'bg-amber-100 text-amber-800' },
  rejected: { label: 'Not selected', tone: 'bg-rose-100 text-rose-800' },
  withdrawn: { label: 'Withdrawn', tone: 'bg-gray-100 text-gray-500' },
};

export type JobProfile = {
  userId: number; fullName: string; headline: string | null; emirate: string | null; experienceYears: number | null;
  visaStatus: string | null; skills: string | null; summary: string | null;
  cv: { id: number; fileName: string; sizeBytes: number; uploadedAt: string } | null;
};

const token = () => {
  try {
    return localStorage.getItem('auth_token');
  } catch {
    return null;
  }
};

// apiCall always sends JSON; the CV upload is multipart.
export async function uploadCv(file: File): Promise<JobProfile> {
  const body = new FormData();
  body.append('cv', file);
  const res = await fetch(`${API_URL}/job-applications/profile/cv`, { method: 'POST', body, headers: { Authorization: `Bearer ${token() ?? ''}` } });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status < 500 && typeof json?.error === 'string' ? json.error : 'The CV could not be uploaded. Try again.', res.status);
  return json.data;
}

// CVs are private, so the browser fetches the file with the sign-in token, then saves it.
export async function downloadCv(id: number, fileName: string) {
  const res = await fetch(`${API_URL}/job-applications/cv/${id}`, { headers: { Authorization: `Bearer ${token() ?? ''}` } });
  if (!res.ok) throw new Error('The CV could not be downloaded.');
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName || 'cv.pdf';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const kb = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

// The screening questions on a job ad (attributes q1–q3).
export const jobQuestions = (attrs: Record<string, unknown> | null | undefined): string[] =>
  ['q1', 'q2', 'q3'].map((k) => attrs?.[k]).filter((q): q is string => typeof q === 'string' && !!q.trim());

export type EmployerProfile = {
  slug: string; companyName: string; emirate: string | null; about: string | null; website: string | null; verified: boolean;
  licenceNumber: string; status: 'pending' | 'approved' | 'rejected'; reviewNote: string | null; licenceFileName: string | null; updatedAt: string;
};

// Company profile with an optional trade licence file (multipart).
export async function saveEmployer(fields: Record<string, string>, licence: File | null): Promise<EmployerProfile> {
  const body = new FormData();
  Object.entries(fields).forEach(([k, v]) => body.append(k, v));
  if (licence) body.append('licence', licence);
  const res = await fetch(`${API_URL}/employers/me`, { method: 'PUT', body, headers: { Authorization: `Bearer ${token() ?? ''}` } });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status < 500 && typeof json?.error === 'string' ? json.error : 'Could not save. Try again.', res.status);
  return json.data;
}

export type Interview = { at: string; place: string | null; note: string | null; reply: 'confirmed' | 'reschedule' | null };

export const interviewWhen = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { timeZone: 'Asia/Dubai', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

// The interview as a calendar file (.ics), fetched with the sign-in token.
export async function downloadInterview(id: number) {
  const res = await fetch(`${API_URL}/job-applications/${id}/interview.ics`, { headers: { Authorization: `Bearer ${token() ?? ''}` } });
  if (!res.ok) throw new Error('Could not download the calendar file.');
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = `suqly-interview-${id}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
