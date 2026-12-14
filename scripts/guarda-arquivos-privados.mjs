#!/usr/bin/env node
// Private-path guard (E01-REQ-05b, E01-REQ-06).
// Fails when any commit of a pull request adds, modifies or renames to or from a private path,
// or when a test source reads one. Private paths hold the owner's real data and secrets.
// Each commit is checked, not only the net change, so a file added and then deleted
// within the PR is still flagged: it would land in Git history.
//
// Usage:
//   node scripts/guarda-arquivos-privados.mjs --diff <base>   # checks every commit in <base>..HEAD
//                                                             # (`git log --no-merges --name-status -M`)
//   node scripts/guarda-arquivos-privados.mjs --testes        # checks string literals in test/ sources
// Exit 1 lists the offending paths.

import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const EXATOS = new Set(['.env', '.dev.vars']);
const PREFIXOS = ['data/', '.wrangler/'];
// Private directories named on their own, as in `readdirSync('data')` or `join('data', 'x.json')`.
// Flagged in test sources only; in a diff a path is always a file.
const DIRETORIOS = new Set(['data', '.wrangler']);
// The guard's own test holds private paths as fixtures on purpose. Only this exact path is exempt.
const TESTE_ISENTO = 'test/guarda-arquivos-privados.test.js';

function semPrefixoRelativo(p) {
  let caminho = String(p ?? '').trim();
  while (caminho.startsWith('./') || caminho.startsWith('../')) {
    caminho = caminho.slice(caminho.startsWith('./') ? 2 : 3);
  }
  return caminho;
}

/** True when the whole path is private: `.env`, `.dev.vars`, or under `data/` or `.wrangler/`. */
export function ehCaminhoPrivado(p) {
  const caminho = semPrefixoRelativo(p);
  return EXATOS.has(caminho) || PREFIXOS.some((prefixo) => caminho.startsWith(prefixo));
}

/**
 * Private paths in `--name-status -M` output (`git diff` or `git log --format=`), one line per change.
 * Deletions pass, so a PR can remove private data committed by mistake.
 * For a rename or copy, the new path is flagged when either side is private.
 */
export function privadosNoDiff(textoNameStatus) {
  const achados = [];
  for (const linha of String(textoNameStatus ?? '').split('\n')) {
    if (!linha.trim()) continue;
    const [status, ...caminhos] = linha.split('\t');
    const tipo = status.charAt(0);
    if (tipo === 'D') continue;
    if (tipo === 'R' || tipo === 'C') {
      const [antigo, novo] = caminhos;
      if (ehCaminhoPrivado(antigo) || ehCaminhoPrivado(novo)) achados.push(novo);
    } else if (ehCaminhoPrivado(caminhos[0])) {
      achados.push(caminhos[0]);
    }
  }
  return achados;
}

const LITERAIS = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;

/** String literals in a source file that name a private path. */
export function leiturasPrivadas(fonte) {
  const achados = [];
  for (const [literal] of String(fonte ?? '').matchAll(LITERAIS)) {
    const valor = literal.slice(1, -1);
    if (ehCaminhoPrivado(valor) || DIRETORIOS.has(semPrefixoRelativo(valor))) achados.push(valor);
  }
  return achados;
}

function fontesDeTeste(dir) {
  const fontes = [];
  for (const entrada of readdirSync(dir, { withFileTypes: true })) {
    const caminho = join(dir, entrada.name);
    if (entrada.isDirectory()) fontes.push(...fontesDeTeste(caminho));
    else if (/\.(m|c)?js$/.test(entrada.name) && relative('.', caminho).split('\\').join('/') !== TESTE_ISENTO) {
      fontes.push(caminho);
    }
  }
  return fontes;
}

function main(args) {
  let achados;
  if (args[0] === '--diff' && args[1]) {
    // quotePath=false keeps non-ASCII paths unquoted, so `data/extrato-março.json` still matches.
    const saida = execFileSync(
      'git',
      ['-c', 'core.quotePath=false', 'log', '--no-merges', '--name-status', '-M', '--format=', `${args[1]}..HEAD`],
      { encoding: 'utf8' },
    );
    achados = privadosNoDiff(saida);
  } else if (args[0] === '--testes') {
    achados = fontesDeTeste('test').flatMap((arquivo) =>
      leiturasPrivadas(readFileSync(arquivo, 'utf8')).map((valor) => `${arquivo}: ${valor}`),
    );
  } else {
    console.error('Usage: guarda-arquivos-privados.mjs --diff <base> | --testes');
    return 2;
  }
  if (achados.length === 0) {
    console.log('Private-path guard: OK');
    return 0;
  }
  console.error('Private-path guard: private paths found:');
  for (const achado of achados) console.error(`  ${achado}`);
  return 1;
}

if (process.argv[1] && basename(fileURLToPath(import.meta.url)) === basename(process.argv[1])) {
  process.exitCode = main(process.argv.slice(2));
}
