import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkCoverage, SCOPE, FLOOR } from '../scripts/coverage.mjs';

const ROOT = '/repo';
const record = (file, lh, lf) => `SF:${ROOT}/${file}\nDA:1,1\nLH:${lh}\nLF:${lf}\nend_of_record`;

test('E01-REQ-03: every file in scope must reach the floor on its own', () => {
  // 90 of 100 and 60 of 100 average 75%, which an aggregate floor of 70% would pass.
  const lcov = [record('src/a.js', 90, 100), record('src/b.js', 60, 100)].join('\n');
  const r = checkCoverage(lcov, ['src/a.js', 'src/b.js'], 70, ROOT);
  assert.deepEqual(r.map((x) => [x.file, x.ok]), [['src/a.js', true], ['src/b.js', false]]);
});

test('E01-REQ-03: a file in scope that is missing from the report fails', () => {
  const r = checkCoverage(record('src/a.js', 100, 100), ['src/a.js', 'src/renamed.js'], 70, ROOT);
  assert.deepEqual(r[1], { file: 'src/renamed.js', percent: null, ok: false });
  assert.deepEqual(checkCoverage('', ['src/a.js'], 70, ROOT)[0].ok, false);
});

test('E01-REQ-03: exactly the floor passes', () => {
  assert.equal(checkCoverage(record('src/a.js', 70, 100), ['src/a.js'], 70, ROOT)[0].ok, true);
});

test('E01-REQ-04 OKR-6: the coverage scope is the five business-rule files, at a 70% floor', () => {
  assert.deepEqual(
    [...SCOPE].sort(),
    ['src/assinaturas.js', 'src/classificar.js', 'src/index.js', 'src/pluggy.js', 'src/sync.js'],
  );
  assert.equal(FLOOR, 70);
});
