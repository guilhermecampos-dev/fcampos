#!/usr/bin/env node
// Tests with line coverage and a per-file floor (E01-REQ-02, E01-REQ-03).
// Node's own `--test-coverage-lines` is an aggregate and ignores files no test imports, so a
// file can fall below the floor, or drop out of the report, while the total still passes.
// This runs the tests with an lcov report and fails unless every file in ESCOPO appears in it
// with at least PISO percent of its lines covered.
//
// Usage: node scripts/cobertura.mjs   (npm run test:coverage)

import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ESCOPO = ['src/classificar.js', 'src/assinaturas.js', 'src/sync.js', 'src/pluggy.js', 'src/index.js'];
export const PISO = 70;

/** Covered and total lines per file, from lcov text, keyed by path relative to `raiz`. */
export function linhasPorArquivo(lcov, raiz = process.cwd()) {
  const arquivos = new Map();
  let atual = null;
  for (const linha of String(lcov ?? '').split('\n')) {
    if (linha.startsWith('SF:')) atual = { arquivo: relative(raiz, linha.slice(3)).split('\\').join('/'), lh: 0, lf: 0 };
    else if (atual && linha.startsWith('LH:')) atual.lh = Number(linha.slice(3));
    else if (atual && linha.startsWith('LF:')) atual.lf = Number(linha.slice(3));
    else if (atual && linha.startsWith('end_of_record')) {
      arquivos.set(atual.arquivo, atual);
      atual = null;
    }
  }
  return arquivos;
}

/** One result per file in scope; a file missing from the report fails. */
export function conferirCobertura(lcov, escopo = ESCOPO, piso = PISO, raiz = process.cwd()) {
  const arquivos = linhasPorArquivo(lcov, raiz);
  return escopo.map((arquivo) => {
    const a = arquivos.get(arquivo);
    if (!a) return { arquivo, percentual: null, ok: false };
    const percentual = a.lf === 0 ? 100 : (100 * a.lh) / a.lf;
    return { arquivo, percentual, ok: percentual >= piso };
  });
}

function main() {
  const dir = mkdtempSync(join(tmpdir(), 'fcampos-cobertura-'));
  try {
    const lcovArquivo = join(dir, 'lcov.info');
    const r = spawnSync(
      process.execPath,
      [
        '--test',
        '--experimental-test-coverage',
        ...ESCOPO.map((arquivo) => `--test-coverage-include=${arquivo}`),
        '--test-reporter=spec',
        '--test-reporter-destination=stdout',
        '--test-reporter=lcov',
        `--test-reporter-destination=${lcovArquivo}`,
        'test/*.test.js',
      ],
      { stdio: 'inherit' },
    );
    let lcov = '';
    try {
      lcov = readFileSync(lcovArquivo, 'utf8');
    } catch {
      // No report: every file below fails as missing.
    }
    const resultados = conferirCobertura(lcov);
    console.log(`coverage: line floor ${PISO}% per file`);
    for (const { arquivo, percentual, ok } of resultados) {
      const valor = percentual === null ? 'missing from the report' : `${percentual.toFixed(2)}%`;
      console.log(`coverage: ${ok ? 'ok  ' : 'FAIL'} ${arquivo} ${valor}`);
    }
    const testesOk = r.status === 0;
    if (!testesOk) console.log('coverage: tests failed');
    return testesOk && resultados.every((x) => x.ok) ? 0 : 1;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

if (process.argv[1] && basename(fileURLToPath(import.meta.url)) === basename(process.argv[1])) {
  process.exitCode = main();
}
