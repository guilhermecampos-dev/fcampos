import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conferirCobertura, ESCOPO, PISO } from '../scripts/cobertura.mjs';

const RAIZ = '/repo';
const registro = (arquivo, lh, lf) => `SF:${RAIZ}/${arquivo}\nDA:1,1\nLH:${lh}\nLF:${lf}\nend_of_record`;

test('E01-REQ-03: every file in scope must reach the floor on its own', () => {
  // 90 of 100 and 60 of 100 average 75%, which an aggregate floor of 70% would pass.
  const lcov = [registro('src/a.js', 90, 100), registro('src/b.js', 60, 100)].join('\n');
  const r = conferirCobertura(lcov, ['src/a.js', 'src/b.js'], 70, RAIZ);
  assert.deepEqual(r.map((x) => [x.arquivo, x.ok]), [['src/a.js', true], ['src/b.js', false]]);
});

test('E01-REQ-03: a file in scope that is missing from the report fails', () => {
  const r = conferirCobertura(registro('src/a.js', 100, 100), ['src/a.js', 'src/renomeado.js'], 70, RAIZ);
  assert.deepEqual(r[1], { arquivo: 'src/renomeado.js', percentual: null, ok: false });
  assert.deepEqual(conferirCobertura('', ['src/a.js'], 70, RAIZ)[0].ok, false);
});

test('E01-REQ-03: exactly the floor passes', () => {
  assert.equal(conferirCobertura(registro('src/a.js', 70, 100), ['src/a.js'], 70, RAIZ)[0].ok, true);
});

test('E01-REQ-04 OKR-6: the coverage scope is the five business-rule files, at a 70% floor', () => {
  assert.deepEqual(
    [...ESCOPO].sort(),
    ['src/assinaturas.js', 'src/classificar.js', 'src/index.js', 'src/pluggy.js', 'src/sync.js'],
  );
  assert.equal(PISO, 70);
});
