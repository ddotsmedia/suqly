#!/usr/bin/env node
// Cross-account authorization check (audit SQ-005). Creates synthetic users on a LOCAL or STAGING
// API, then checks that one user cannot read or change another user's data.
// Usage: API=http://localhost:3001 [ADMIN_TOKEN=...] node scripts/authz-check.mjs
// It writes test data, so it refuses to run against the production site.
const API = (process.env.API || 'http://localhost:3001').replace(/\/$/, '');
if (/suqly\.com/i.test(API)) {
  console.error('Refusing to run against production. Use a local or staging API.');
  process.exit(2);
}

const run = Date.now().toString(36);
const results = [];
let failed = 0;

async function call(method, path, token, body) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (body instanceof FormData) payload = body;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(API + path, { method, headers, body: payload });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* not JSON */ }
  return { status: res.status, json, text };
}

const data = (r) => r.json?.data ?? r.json;

function expectDenied(name, r) {
  const ok = r.status === 401 || r.status === 403 || r.status === 404;
  if (!ok) failed++;
  results.push([ok ? 'PASS' : 'FAIL', name, r.status]);
}
function expectAllowed(name, r) {
  const ok = r.status >= 200 && r.status < 300;
  if (!ok) failed++;
  results.push([ok ? 'PASS' : 'FAIL', `${name} (control)`, r.status]);
}
function must(r, what) {
  if (r.status >= 300) throw new Error(`${what} failed: ${r.status} ${r.text.slice(0, 200)}`);
  return data(r);
}

let phoneSeq = Math.floor(Math.random() * 900000);
async function user(tag) {
  const r = await call('POST', '/auth/register', null, {
    name: `Authz ${tag}`,
    email: `authz-${tag}-${run}@example.test`,
    phone: `+97150${String(1000000 + ++phoneSeq).slice(-7)}`,
    password: `Authz-${run}-Passw0rd!`,
    termsAccepted: true,
  });
  const d = must(r, `register ${tag}`);
  return { token: d.token, id: d.user.id };
}

async function ad(owner, category, extra = {}) {
  const created = must(
    await call('POST', '/listings', owner.token, {
      title: `Authz ${category} ${run}`,
      description: 'Synthetic listing created by the authorization check. Safe to delete.',
      category,
      price: 1500,
      emirate: 'dubai',
      ...extra,
    }),
    `create ${category} ad`,
  );
  const pub = must(await call('POST', `/listings/${created.id}/publish`, owner.token), `publish ${category} ad`);
  // When "approve new ads" is on, an admin token (ADMIN_TOKEN) is needed to make the ad live.
  if (pub?.status === 'pending_review') {
    if (!process.env.ADMIN_TOKEN) throw new Error('New ads need approval here: set ADMIN_TOKEN to an admin session token.');
    must(await call('POST', `/admin/approvals/${created.id}/approve`, process.env.ADMIN_TOKEN), `approve ${category} ad`);
  }
  return created.id;
}

async function main() {
  const A = await user('a'); // seller and employer
  const B = await user('b'); // buyer and applicant
  const C = await user('c'); // unrelated user

  // Anonymous access to private APIs.
  for (const p of ['/users/me', '/users/me/export', '/messages/conversations', '/listings/saved-searches', '/job-applications/profile']) {
    expectDenied(`anonymous GET ${p}`, await call('GET', p));
  }
  // A normal user on admin APIs.
  for (const p of ['/admin/users', '/admin/listings', '/admin/settings/feature-flags']) {
    expectDenied(`user GET ${p}`, await call('GET', p, C.token));
  }

  // Listings owned by A.
  const goods = await ad(A, 'goods');
  expectDenied('C edits A\'s ad', await call('PUT', `/listings/${goods}`, C.token, { title: 'hijacked' }));
  expectDenied('C marks A\'s ad sold', await call('PUT', `/listings/${goods}/mark-sold`, C.token));
  expectDenied('C deletes A\'s ad', await call('DELETE', `/listings/${goods}`, C.token));
  expectDenied('C attaches a photo to A\'s ad', await call('POST', `/listings/${goods}/images`, C.token, { imageUrl: `${API}/uploads/authz-${run}.webp` }));
  const still = data(await call('GET', `/listings/${goods}`));
  const intact = still?.title === `Authz goods ${run}`;
  if (!intact) failed++;
  results.push([intact ? 'PASS' : 'FAIL', 'A\'s ad unchanged after the attempts', 200]);
  expectAllowed('A edits own ad', await call('PUT', `/listings/${goods}`, A.token, { title: `Authz goods ${run}` }));

  // Saved searches.
  const search = must(await call('POST', '/listings/saved-searches', A.token, { name: `authz ${run}`, query: 'sofa' }), 'saved search');
  expectDenied('C reads A\'s saved search', await call('GET', `/listings/saved-searches/${search.id}`, C.token));
  expectDenied('C changes A\'s saved search', await call('PUT', `/listings/saved-searches/${search.id}`, C.token, { name: 'x' }));
  expectDenied('C deletes A\'s saved search', await call('DELETE', `/listings/saved-searches/${search.id}`, C.token));

  // Jobs: A posts a job, B applies, C must not see or change the application or B's CV.
  const job = await ad(A, 'jobs', { attributes: { sector: 'sales', jobType: 'full-time' } });
  must(await call('PUT', '/job-applications/profile', B.token, { fullName: 'Authz Applicant', summary: 'Synthetic applicant.' }), 'job profile');
  const cvForm = new FormData();
  cvForm.append('cv', new Blob([Buffer.from('%PDF-1.4\n%synthetic\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n')], { type: 'application/pdf' }), 'cv.pdf');
  const cv = data(await call('POST', '/job-applications/profile/cv', B.token, cvForm));
  const app = must(await call('POST', `/job-applications/apply/${job}`, B.token, { coverNote: 'Synthetic application.' }), 'apply');
  expectDenied('C moves B\'s application', await call('POST', `/job-applications/${app.id}/status`, C.token, { status: 'shortlisted' }));
  expectDenied('B moves own application (employer-only)', await call('POST', `/job-applications/${app.id}/status`, B.token, { status: 'offer' }));
  const cvId = cv?.cvId ?? cv?.id ?? app.cvId;
  if (cvId) {
    expectDenied('C downloads B\'s CV', await call('GET', `/job-applications/cv/${cvId}`, C.token));
    expectAllowed('A (employer) downloads the CV sent to them', await call('GET', `/job-applications/cv/${cvId}`, A.token));
  }
  expectAllowed('A (employer) moves the application', await call('POST', `/job-applications/${app.id}/status`, A.token, { status: 'viewed' }));

  // Bookings: A offers a service, B books, C must not accept or decline it.
  const service = await ad(A, 'services');
  const day = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  const booking = must(await call('POST', `/bookings/request/${service}`, B.token, { day, slot: 'morning' }), 'booking');
  expectDenied('C accepts B\'s booking with A', await call('POST', `/bookings/${booking.id}/accept`, C.token));
  expectDenied('B accepts own booking (provider-only)', await call('POST', `/bookings/${booking.id}/accept`, B.token));

  // Profiles and data export.
  expectDenied('C edits A\'s profile', await call('PUT', `/users/${A.id}`, C.token, { displayName: 'hijacked' }));
  const exp = await call('GET', '/users/me/export', C.token);
  const own = exp.status === 200 && exp.json?.profile?.id === C.id && !JSON.stringify(exp.json).includes(`Authz goods ${run}`);
  const noSecrets = exp.status === 200 && !('passwordHash' in (exp.json?.profile ?? {}));
  if (!own || !noSecrets) failed++;
  results.push([own && noSecrets ? 'PASS' : 'FAIL', 'C\'s export holds only C\'s data, no password hash', exp.status]);

  for (const [verdict, name, status] of results) console.log(`${verdict}  ${String(status).padEnd(3)}  ${name}`);
  console.log(`\n${results.length - failed}/${results.length} checks passed. Synthetic users: authz-{a,b,c}-${run}@example.test`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
