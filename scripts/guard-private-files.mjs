#!/usr/bin/env node
// Private-path guard (E01-REQ-05b, E01-REQ-06).
// Fails when any commit of a pull request adds, modifies or renames to or from a private path,
// or when a test source reads one. Private paths hold the owner's real data and secrets.
// Each commit is checked, not only the net change, so a file added and then deleted
// within the PR is still flagged: it would land in Git history. Merge commits are checked
// against their first parent, so a private file added while resolving a merge is flagged too.
//
// Usage:
//   node scripts/guard-private-files.mjs --diff <base>   # checks every commit in <base>..HEAD
//                                                        # (`git log -z --name-status -M --diff-merges=first-parent`)
//   node scripts/guard-private-files.mjs --tests         # checks string literals in test/ sources
// Exit 1 lists the offending paths.

import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

// Secret files at any depth: `.env`, `.env.local`, `.dev.vars`, `.dev.vars.staging` and the like.
// Example files (`.env.example`, `.dev.vars.example`) hold variable names only and are allowed.
const SECRETS = /^(?:\.env|\.dev\.vars)(?:\..+)?$/;
const EXAMPLE = /\.example$/;
const PREFIXES = ['data/', '.wrangler/'];
// Private directories named on their own, as in `readdirSync('data')` or `join('data', 'x.json')`.
// Flagged in test sources only; in a diff a path is always a file.
const DIRECTORIES = new Set(['data', '.wrangler']);
// The guard's own test holds private paths as fixtures on purpose. Only this exact path is exempt.
const EXEMPT_TEST = 'test/guard-private-files.test.js';

function withoutRelativePrefix(p) {
  let path = String(p ?? '').trim();
  while (path.startsWith('./') || path.startsWith('../')) {
    path = path.slice(path.startsWith('./') ? 2 : 3);
  }
  return path;
}

/**
 * True when the whole path is private: a `.env*` or `.dev.vars*` file at any depth (except
 * `*.example`), or anything under `data/` or `.wrangler/` at the root.
 */
export function isPrivatePath(p) {
  const path = withoutRelativePrefix(p);
  const name = path.split('/').pop();
  if (SECRETS.test(name) && !EXAMPLE.test(name)) return true;
  return PREFIXES.some((prefix) => path.startsWith(prefix));
}

/**
 * Private paths in `-z --name-status -M` output (`git diff` or `git log --format=`): NUL-separated
 * fields, a status followed by one path, or by two for a rename or copy. NUL output keeps every path
 * verbatim; git would otherwise C-quote paths holding `"`, `\\` or a tab.
 * Deletions pass, so a PR can remove private data committed by mistake.
 * For a rename or copy, the new path is flagged when either side is private.
 */
export function privatePathsInDiff(zOutput) {
  const found = [];
  const fields = String(zOutput ?? '').split('\0');
  for (let i = 0; i < fields.length; i++) {
    // Blank fields separate commits; the newline git leaves before each status is not part of it.
    const status = fields[i].trim();
    if (!status) continue;
    const kind = status.charAt(0);
    if (kind === 'R' || kind === 'C') {
      const [oldPath, newPath] = [fields[i + 1], fields[i + 2]];
      i += 2;
      if (isPrivatePath(oldPath) || isPrivatePath(newPath)) found.push(newPath);
    } else {
      const path = fields[i + 1];
      i += 1;
      if (kind !== 'D' && isPrivatePath(path)) found.push(path);
    }
  }
  return found;
}

const LITERALS = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;

/** String literals in a source file that name a private path. */
export function privateReads(source) {
  const found = [];
  for (const [literal] of String(source ?? '').matchAll(LITERALS)) {
    const value = literal.slice(1, -1);
    if (isPrivatePath(value) || DIRECTORIES.has(withoutRelativePrefix(value))) found.push(value);
  }
  return found;
}

function testSources(dir) {
  const sources = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) sources.push(...testSources(path));
    else if (/\.(m|c)?js$/.test(entry.name) && relative('.', path).split('\\').join('/') !== EXEMPT_TEST) {
      sources.push(path);
    }
  }
  return sources;
}

function main(args) {
  let found;
  if (args[0] === '--diff' && args[1]) {
    // -z keeps paths verbatim, so `data/extrato-março.json` still matches.
    const output = execFileSync(
      'git',
      ['log', '-z', '--diff-merges=first-parent', '--name-status', '-M', '--format=', `${args[1]}..HEAD`],
      { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
    );
    found = privatePathsInDiff(output);
  } else if (args[0] === '--tests') {
    found = testSources('test').flatMap((file) =>
      privateReads(readFileSync(file, 'utf8')).map((value) => `${file}: ${value}`),
    );
  } else {
    console.error('Usage: guard-private-files.mjs --diff <base> | --tests');
    return 2;
  }
  if (found.length === 0) {
    console.log('Private-path guard: OK');
    return 0;
  }
  console.error('Private-path guard: private paths found:');
  for (const path of found) console.error(`  ${path}`);
  return 1;
}

if (process.argv[1] && basename(fileURLToPath(import.meta.url)) === basename(process.argv[1])) {
  process.exitCode = main(process.argv.slice(2));
}
