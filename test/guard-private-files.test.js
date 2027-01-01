import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isPrivatePath, privateReads, privatePathsInDiff } from '../scripts/guard-private-files.mjs';
import { withTemporaryRepository } from './helper-git.js';

const SCRIPT = fileURLToPath(new URL('../scripts/guard-private-files.mjs', import.meta.url));

// Synthetic inputs only. This file is exempt from the `--tests` scan by name.

test('E01-REQ-05b: only whole private paths are private', () => {
  for (const p of [
    '.env',
    '.dev.vars',
    '.env.local',
    '.env.production',
    '.dev.vars.staging',
    'worker/.env',
    'docs/.dev.vars',
    'data/x.json',
    './data/x.json',
    '../data/x.json',
    '.wrangler/state/db.sqlite',
  ]) {
    assert.equal(isPrivatePath(p), true, p);
  }
  for (const p of ['.env.example', '.dev.vars.example', 'worker/.env.example', 'test/fixtures/data/y.json', 'src/data.js', 'database/x.json', 'src/env.js', '.envrc.md']) {
    assert.equal(isPrivatePath(p), false, p);
  }
});

test('E01-REQ-05b: only the data/x.json reads in test sources are flagged', () => {
  const sources = [
    "const a = JSON.parse(readFileSync('data/x.json', 'utf8'));",
    'const b = readFileSync("../data/x.json");',
    "// copy values from .env.example\nconst example = '.env.example';",
    'const c = readFileSync(`test/fixtures/data/y.json`);',
    "const d = readdirSync('data');",
    "const e = readFileSync(join('./data', 'x.json'));",
    'const f = rmSync("../.wrangler");',
    "const g = 'database';",
  ];
  assert.deepEqual(sources.map(privateReads), [['data/x.json'], ['../data/x.json'], [], [], ['data'], ['./data'], ['../.wrangler'], []]);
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
  ]
    .join('\t')
    .split('\t')
    .join('\0');
  assert.deepEqual(privatePathsInDiff(diff), ['.env', 'data/x.json', 'data/z.json', 'notes2.json']);
});

test('E01-REQ-06: a private file added in one commit and deleted in the next is still flagged', () => {
  // `git log -z --name-status --format=` output: NUL-separated fields, newest commit first.
  const commits = ['D', 'data/x.json', 'M', 'src/classificar.js', 'A', 'data/x.json', ''].join('\0');
  assert.deepEqual(privatePathsInDiff(commits), ['data/x.json']);
});

test('E01-REQ-06: a clean diff passes', () => {
  assert.deepEqual(privatePathsInDiff('M\0src/classificar.js\0A\0test/new.test.js\0'), []);
  assert.deepEqual(privatePathsInDiff(''), []);
});

test('E01-REQ-06: the guard script flags private files a PR added and then deleted, by name', () => {
  withTemporaryRepository((dir, git) => {
    writeFileSync(join(dir, 'README.md'), 'base\n');
    git('add', '.');
    git('commit', '-m', 'base');
    git('tag', 'base');
    mkdirSync(join(dir, 'data'));
    writeFileSync(join(dir, 'data', 'x.json'), '{}\n');
    writeFileSync(join(dir, 'data', 'março.json'), '{}\n');
    git('add', '.');
    git('commit', '-m', 'add');
    git('rm', '-r', '-q', 'data');
    git('commit', '-m', 'remove');

    const r = spawnSync(process.execPath, [SCRIPT, '--diff', 'base'], { cwd: dir, encoding: 'utf8' });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stderr, /data\/x\.json/);
    assert.match(r.stderr, /data\/março\.json/);
  });
});

test('E01-REQ-06: the guard script flags a private file added while resolving a merge', () => {
  withTemporaryRepository((dir, git) => {
    writeFileSync(join(dir, 'README.md'), 'base\n');
    git('add', '.');
    git('commit', '-m', 'base');
    git('tag', 'base');
    git('checkout', '-q', '-b', 'other');
    writeFileSync(join(dir, 'other.txt'), 'x\n');
    git('add', '.');
    git('commit', '-m', 'other');
    git('checkout', '-q', '-');
    writeFileSync(join(dir, 'history.txt'), 'x\n');
    git('add', '.');
    git('commit', '-m', 'history');
    git('merge', '-q', '--no-ff', '--no-commit', 'other');
    writeFileSync(join(dir, '.env.local'), 'X=1\n');
    git('add', '.');
    git('commit', '-m', 'merge');

    const r = spawnSync(process.execPath, [SCRIPT, '--diff', 'base'], { cwd: dir, encoding: 'utf8' });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stderr, /\.env\.local/);
  });
});

test('E01-REQ-06: the guard script passes a clean PR', () => {
  withTemporaryRepository((dir, git) => {
    writeFileSync(join(dir, 'README.md'), 'base\n');
    git('add', '.');
    git('commit', '-m', 'base');
    git('tag', 'base');
    writeFileSync(join(dir, 'new.js'), 'export {};\n');
    git('add', '.');
    git('commit', '-m', 'new');

    const r = spawnSync(process.execPath, [SCRIPT, '--diff', 'base'], { cwd: dir, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  });
});
