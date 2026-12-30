import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { withTemporaryRepository } from './helper-git.js';

const SCRIPT = fileURLToPath(new URL('../scripts/scan-secrets.mjs', import.meta.url));

const hasGitleaks = !spawnSync('gitleaks', ['version']).error;
// Locally the scanner is optional; in CI a missing scanner must fail, never skip.
const skip = !hasGitleaks && !process.env.CI ? 'gitleaks not installed' : false;

// gitleaks' documented sample key, built from pieces so the committed file never holds it.
function lineWithSecret() {
  const sample = 'cafe' + 'babe' + ':' + 'dead' + 'beef';
  const variable = ['BUNDLE', 'ENTERPRISE', '', 'CONTRIBSYS', '', 'COM'].join('_');
  return `export ${variable}=${sample}\n`;
}

test('E01-REQ-15: the secret scan fails on gitleaks\' documented sample key', { skip }, () => {
  assert.ok(hasGitleaks, 'gitleaks must be installed in CI');
  const dir = mkdtempSync(join(tmpdir(), 'fcampos-secret-'));
  try {
    writeFileSync(join(dir, 'config.sh'), lineWithSecret());
    const r = spawnSync(process.execPath, [SCRIPT, dir], { encoding: 'utf8' });
    const output = `${r.stdout}${r.stderr}`;
    assert.equal(r.status, 1, `scan should report a finding\n${output}`);
    assert.match(output, /leaks found/i);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('E01-REQ-15: the history scan fails on a secret added and then removed in the range', { skip }, () => {
  assert.ok(hasGitleaks, 'gitleaks must be installed in CI');
  withTemporaryRepository((dir, git) => {
    writeFileSync(join(dir, 'README.md'), 'base\n');
    git('add', '.');
    git('commit', '-m', 'base');
    git('tag', 'base');
    // An inline allow comment must not silence the finding.
    writeFileSync(join(dir, 'config.sh'), lineWithSecret().replace('\n', ' # gitleaks:allow\n'));
    git('add', '.');
    git('commit', '-m', 'add');
    git('rm', '-q', 'config.sh');
    git('commit', '-m', 'remove');

    const r = spawnSync(process.execPath, [SCRIPT, '--git', 'base..HEAD', dir], { encoding: 'utf8' });
    const output = `${r.stdout}${r.stderr}`;
    assert.equal(r.status, 1, `scan should report a finding\n${output}`);
    assert.match(output, /leaks found/i);
  });
});
