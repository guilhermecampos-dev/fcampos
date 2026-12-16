import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { comRepositorioTemporario } from './ajuda-git.js';

const SCRIPT = fileURLToPath(new URL('../scripts/varrer-segredos.mjs', import.meta.url));

const temGitleaks = !spawnSync('gitleaks', ['version']).error;
// Locally the scanner is optional; in CI a missing scanner must fail, never skip.
const pular = !temGitleaks && !process.env.CI ? 'gitleaks not installed' : false;

// gitleaks' documented sample key, built from pieces so the committed file never holds it.
function linhaComSegredo() {
  const chave = 'cafe' + 'babe' + ':' + 'dead' + 'beef';
  const variavel = ['BUNDLE', 'ENTERPRISE', '', 'CONTRIBSYS', '', 'COM'].join('_');
  return `export ${variavel}=${chave}\n`;
}

test('E01-REQ-15: the secret scan fails on gitleaks\' documented sample key', { skip: pular }, () => {
  assert.ok(temGitleaks, 'gitleaks must be installed in CI');
  const dir = mkdtempSync(join(tmpdir(), 'fcampos-segredo-'));
  try {
    writeFileSync(join(dir, 'config.sh'), linhaComSegredo());
    const r = spawnSync(process.execPath, [SCRIPT, dir], { encoding: 'utf8' });
    const saida = `${r.stdout}${r.stderr}`;
    assert.equal(r.status, 1, `scan should report a finding\n${saida}`);
    assert.match(saida, /leaks found/i);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('E01-REQ-15: the history scan fails on a secret added and then removed in the range', { skip: pular }, () => {
  assert.ok(temGitleaks, 'gitleaks must be installed in CI');
  comRepositorioTemporario((dir, git) => {
    writeFileSync(join(dir, 'README.md'), 'base\n');
    git('add', '.');
    git('commit', '-m', 'base');
    git('tag', 'base');
    // An inline allow comment must not silence the finding.
    writeFileSync(join(dir, 'config.sh'), linhaComSegredo().replace('\n', ' # gitleaks:allow\n'));
    git('add', '.');
    git('commit', '-m', 'add');
    git('rm', '-q', 'config.sh');
    git('commit', '-m', 'remove');

    const r = spawnSync(process.execPath, [SCRIPT, '--git', 'base..HEAD', dir], { encoding: 'utf8' });
    const saida = `${r.stdout}${r.stderr}`;
    assert.equal(r.status, 1, `scan should report a finding\n${saida}`);
    assert.match(saida, /leaks found/i);
  });
});
