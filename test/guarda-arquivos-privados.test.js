import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ehCaminhoPrivado, leiturasPrivadas, privadosNoDiff } from '../scripts/guarda-arquivos-privados.mjs';

// Synthetic inputs only. This file is exempt from the `--testes` scan by name.

test('E01-REQ-05b: only whole private paths are private', () => {
  for (const p of ['.env', '.dev.vars', 'data/x.json', './data/x.json', '../data/x.json', '.wrangler/state/db.sqlite']) {
    assert.equal(ehCaminhoPrivado(p), true, p);
  }
  for (const p of ['.env.example', 'test/fixtures/data/y.json', 'src/data.js', 'database/x.json', 'docs/.env']) {
    assert.equal(ehCaminhoPrivado(p), false, p);
  }
});

test('E01-REQ-05b: only the data/x.json reads in test sources are flagged', () => {
  const fontes = [
    "const a = JSON.parse(readFileSync('data/x.json', 'utf8'));",
    'const b = readFileSync("../data/x.json");',
    "// copy values from .env.example\nconst exemplo = '.env.example';",
    'const c = readFileSync(`test/fixtures/data/y.json`);',
    "const d = readdirSync('data');",
    "const e = readFileSync(join('./data', 'x.json'));",
    'const f = rmSync("../.wrangler");',
    "const g = 'database';",
  ];
  assert.deepEqual(fontes.map(leiturasPrivadas), [['data/x.json'], ['../data/x.json'], [], [], ['data'], ['./data'], ['../.wrangler'], []]);
});

test('E01-REQ-06: PR diff flags added, modified and renamed private paths; deletions pass', () => {
  const diff = [
    'A\t.env',
    'M\tdata/x.json',
    'R100\tnotes.json\tdata/z.json',
    'R087\tdata/w.json\tnotes2.json',
    'D\tdata/old.json',
    'A\t.env.example',
    'A\ttest/fixtures/data/y.json',
  ].join('\n');
  assert.deepEqual(privadosNoDiff(diff), ['.env', 'data/x.json', 'data/z.json', 'notes2.json']);
});

test('E01-REQ-06: a private file added in one commit and deleted in the next is still flagged', () => {
  // `git log --name-status --format=` output: one block per commit, newest first, blank lines between.
  const commits = ['D\tdata/x.json', '', 'M\tsrc/classificar.js', 'A\tdata/x.json', ''].join('\n');
  assert.deepEqual(privadosNoDiff(commits), ['data/x.json']);
});

test('E01-REQ-06: a clean diff passes', () => {
  assert.deepEqual(privadosNoDiff('M\tsrc/classificar.js\nA\ttest/novo.test.js\n'), []);
  assert.deepEqual(privadosNoDiff(''), []);
});
