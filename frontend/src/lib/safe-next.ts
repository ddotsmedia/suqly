// Where to send a user after sign-in. Only same-site paths are allowed, so a crafted
// ?next= link cannot redirect someone to another website (open redirect).
export function safeNextPath(next: string | null | undefined, fallback = '/seller/dashboard'): string {
  if (!next || next.length > 500) return fallback;
  if (!next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return fallback;
  // Reject whitespace and control characters, which browsers strip and can turn into "//host".
  if ([...next].some((ch) => ch.charCodeAt(0) < 0x20 || /\s/.test(ch))) return fallback;
  try {
    const url = new URL(next, 'https://suqly.com');
    if (url.origin !== 'https://suqly.com') return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
