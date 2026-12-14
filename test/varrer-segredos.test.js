import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('../scripts/varrer-segredos.mjs', import.meta.url));

const temGitleaks = !spawnSync('gitleaks', ['version']).error;
// Locally the scanner is optional; in CI a missing scanner must fail, never skip.
const pular = !temGitleaks && !process.env.CI ? 'gitleaks not installed' : false;

test('E01-REQ-15: the secret scan fails on gitleaks\' documented sample key', { skip: pular }, () => {
  assert.ok(temGitleaks, 'gitleaks must be installed in CI');
  const dir = mkdtempSync(join(tmpdir(), 'fcampos-segredo-'));
  try {
    // Built from pieces so the committed file never holds the sample key itself.
    const chave = 'cafe' + 'babe' + ':' + 'dead' + 'beef';
    const variavel = ['BUNDLE', 'ENTERPRISE', '', 'CONTRIBSYS', '', 'COM'].join('_');
    writeFileSync(join(dir, 'config.sh'), `export ${variavel}=${chave}\n`);
    const r = spawnSync(process.execPath, [SCRIPT, dir], { encoding: 'utf8' });
    const saida = `${r.stdout}${r.stderr}`;
    assert.equal(r.status, 1, `scan should report a finding\n${saida}`);
    assert.match(saida, /leaks found/i);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
