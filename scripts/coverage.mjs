#!/usr/bin/env node
// Tests with line coverage and a per-file floor (E01-REQ-02, E01-REQ-03).
// Node's own `--test-coverage-lines` is an aggregate and ignores files no test imports, so a
// file can fall below the floor, or drop out of the report, while the total still passes.
// This runs the tests with an lcov report and fails unless every file in SCOPE appears in it
// with at least FLOOR percent of its lines covered.
//
// Usage: node scripts/coverage.mjs   (npm run test:coverage)

import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SCOPE = ['src/classificar.js', 'src/assinaturas.js', 'src/sync.js', 'src/pluggy.js', 'src/index.js'];
export const FLOOR = 70;

/** Covered and total lines per file, from lcov text, keyed by path relative to `root`. */
export function linesPerFile(lcov, root = process.cwd()) {
  const files = new Map();
  let current = null;
  for (const line of String(lcov ?? '').split('\n')) {
    if (line.startsWith('SF:')) current = { file: relative(root, line.slice(3)).split('\\').join('/'), lh: 0, lf: 0 };
    else if (current && line.startsWith('LH:')) current.lh = Number(line.slice(3));
    else if (current && line.startsWith('LF:')) current.lf = Number(line.slice(3));
    else if (current && line.startsWith('end_of_record')) {
      files.set(current.file, current);
      current = null;
    }
  }
  return files;
}

/** One result per file in scope; a file missing from the report fails. */
export function checkCoverage(lcov, scope = SCOPE, floor = FLOOR, root = process.cwd()) {
  const files = linesPerFile(lcov, root);
  return scope.map((file) => {
    const a = files.get(file);
    if (!a) return { file, percent: null, ok: false };
    const percent = a.lf === 0 ? 100 : (100 * a.lh) / a.lf;
    return { file, percent, ok: percent >= floor };
  });
}

function main() {
  const dir = mkdtempSync(join(tmpdir(), 'fcampos-coverage-'));
  try {
    const lcovFile = join(dir, 'lcov.info');
    const r = spawnSync(
      process.execPath,
      [
        '--test',
        '--experimental-test-coverage',
        ...SCOPE.map((file) => `--test-coverage-include=${file}`),
        '--test-reporter=spec',
        '--test-reporter-destination=stdout',
        '--test-reporter=lcov',
        `--test-reporter-destination=${lcovFile}`,
        'test/*.test.js',
      ],
      { stdio: 'inherit' },
    );
    let lcov = '';
    try {
      lcov = readFileSync(lcovFile, 'utf8');
    } catch {
      // No report: every file below fails as missing.
    }
    const results = checkCoverage(lcov);
    console.log(`coverage: line floor ${FLOOR}% per file`);
    for (const { file, percent, ok } of results) {
      const value = percent === null ? 'missing from the report' : `${percent.toFixed(2)}%`;
      console.log(`coverage: ${ok ? 'ok  ' : 'FAIL'} ${file} ${value}`);
    }
    const testsOk = r.status === 0;
    if (!testsOk) console.log('coverage: tests failed');
    return testsOk && results.every((x) => x.ok) ? 0 : 1;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

if (process.argv[1] && basename(fileURLToPath(import.meta.url)) === basename(process.argv[1])) {
  process.exitCode = main();
}
