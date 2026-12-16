#!/usr/bin/env node
// Secret scan (E01-REQ-15). The single command that CI and test/varrer-segredos.test.js both run.
// Usage:
//   node scripts/varrer-segredos.mjs [dir]                  # the files in <dir> (default: .)
//   node scripts/varrer-segredos.mjs --git <range> [dir]    # every commit in <range>, e.g. origin/develop..HEAD
// The tree scan misses a secret added in one commit and removed in the next; the history scan
// catches it, since merging the PR would put that commit in the repository's history.
// Merge commits are scanned against their first parent.
// `--ignore-gitleaks-allow` stops a change from silencing its own finding with `gitleaks:allow`.
// Passes gitleaks' exit code through: 0 clean, non-zero on a finding or an error.

import { spawnSync } from 'node:child_process';

const COMUNS = ['--no-banner', '--redact', '--ignore-gitleaks-allow'];

const args = process.argv.slice(2);
let gitleaksArgs;
if (args[0] === '--git') {
  if (!args[1]) {
    console.error('Usage: varrer-segredos.mjs [dir] | --git <range> [dir]');
    process.exit(2);
  }
  gitleaksArgs = ['git', ...COMUNS, `--log-opts=--diff-merges=first-parent ${args[1]}`, args[2] || '.'];
} else {
  gitleaksArgs = ['dir', ...COMUNS, args[0] || '.'];
}

const r = spawnSync('gitleaks', gitleaksArgs, { stdio: 'inherit' });

if (r.error) {
  console.error(`Secret scan: could not run gitleaks (${r.error.code || r.error.message})`);
  process.exitCode = 127;
} else {
  process.exitCode = r.status ?? 1;
}
