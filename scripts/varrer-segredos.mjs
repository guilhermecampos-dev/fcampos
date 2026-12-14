#!/usr/bin/env node
// Secret scan (E01-REQ-15). The single command that CI and test/varrer-segredos.test.js both run.
// Usage: node scripts/varrer-segredos.mjs [dir]   (default: the current directory)
// Passes gitleaks' exit code through: 0 clean, non-zero on a finding or an error.

import { spawnSync } from 'node:child_process';

const dir = process.argv[2] || '.';
const r = spawnSync('gitleaks', ['dir', '--no-banner', '--redact', dir], { stdio: 'inherit' });

if (r.error) {
  console.error(`Secret scan: could not run gitleaks (${r.error.code || r.error.message})`);
  process.exitCode = 127;
} else {
  process.exitCode = r.status ?? 1;
}
