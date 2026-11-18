#!/usr/bin/env node
// CI security gate: fails on any high or critical production advisory, except the few listed
// below after a reachability review. Each exception names its advisory, why it cannot be
// triggered here, and a review date; after that date it blocks again until re-checked.
const { execSync } = require('child_process');

const REVIEWED = {
  // picomatch <= 4.0.7 ReDoS (CVE-2026-33671), no patched release yet. Needs an attacker-supplied
  // glob pattern. Only reached through @sentry/nextjs -> @rollup/plugin-commonjs at build time,
  // with patterns from our own config; no request ever feeds a glob. Fix offered by npm is a
  // major downgrade of @sentry/nextjs (11 -> 8), which we do not take.
  'GHSA-fc5q-39xc-vjpf': { until: '2027-01-31', packages: ['picomatch', 'fdir', '@rollup/pluginutils', '@rollup/plugin-commonjs', '@sentry/nextjs'] },
};

let report;
try {
  report = JSON.parse(execSync('npm audit --omit=dev --json', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
} catch (error) {
  // npm audit exits non-zero when it finds anything; the JSON is still on stdout.
  report = JSON.parse(error.stdout || '{}');
}

const today = new Date().toISOString().slice(0, 10);
// Advisory ids behind a package, following "via" links through other packages.
function advisories(name, seen = new Set()) {
  const v = report.vulnerabilities?.[name];
  if (!v || seen.has(name)) return [];
  seen.add(name);
  return v.via.flatMap((x) => (typeof x === 'string' ? advisories(x, seen) : [String(x.url || '').split('/').pop()]));
}

const blocking = [];
for (const [name, v] of Object.entries(report.vulnerabilities || {})) {
  if (v.severity !== 'high' && v.severity !== 'critical') continue;
  const ids = [...new Set(advisories(name))];
  const open = ids.filter((id) => !(REVIEWED[id] && REVIEWED[id].until >= today && REVIEWED[id].packages.includes(name)));
  if (open.length || !ids.length) blocking.push(`${name} (${v.severity}): ${open.join(', ') || 'unknown advisory'}`);
  else console.log(`reviewed, not reachable: ${name} ${ids.join(', ')}`);
}

if (blocking.length) {
  console.error('High or critical production advisories:\n  ' + blocking.join('\n  '));
  process.exit(1);
}
console.log('Security gate passed: no unreviewed high or critical production advisories.');
