---
title: 'Every PR proves the money rules in CI'
type: feature
ticket: '1'
created: '2026-12-10'
status: in-review
baseline_revision: 'bff5cfaa1e372b8e95e291456f352bdb10a7cae1'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context: [src/classificar.js, src/assinaturas.js, test/classificar.test.js, package.json]
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-01, E01-REQ-02, E01-REQ-14, E01-REQ-03, E01-REQ-04, E01-REQ-05, E01-REQ-06, E01-REQ-15, E01-REQ-07, E01-REQ-12, E01-REQ-13, INV-1, INV-3, INV-4, INV-17, OKR-6, OKR-8

**Problem:** Nothing runs the tests on a pull request, so a change that breaks a money rule, drops coverage, commits private data or leaks a secret can merge unnoticed.

**Approach:** A GitHub Actions workflow on PRs to `develop`/`main` runs the private-path guard, the gitleaks scan and `npm run test:coverage` (Node built-in coverage, 70% line floor) in one job with a 5-minute timeout. New tests prove INV-1/3/4/17 and pin the INV-17 gap; a test strategy maps every ID to its test.

**Decision (OQ-4, owner, 2026-12-10):** runner `node:test`; coverage is Node's built-in coverage with `--test-coverage-lines=70` on a pinned Node 22 in CI; secret scanner gitleaks v8.30.1 in directory mode (`gitleaks dir`), run by one script that CI and the REQ-15 test both call; story 2's local database is `node:sqlite`.

## Boundaries & Constraints

**Always:** INV-1 (Integer cents), INV-3 (Not spending), INV-4 (Refunds and yields), INV-17 (Partner deposits are income). `npm test` stays `node --test test/*.test.js`. Test data is synthetic. Existing results in `test/classificar.test.js` do not change. New identifiers in Portuguese like the files around them; comments, test titles and documents in English.

**Never:** change classification behavior (E04 fixes INV-17); cover `src/sync.js`, `src/pluggy.js`, `src/index.js` (story 1.2); browser tests (E08); commit a real or sample secret (the REQ-15 key is built at test time); call Pluggy.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-05b | Private read in a test source | sources opening `data/x.json`, `../data/x.json`; mentioning `.env.example`, `test/fixtures/data/y.json` | only the `data/x.json` reads are flagged | guard test file exempt by name |
| E01-REQ-06 | PR diff | `A .env`, `M data/x.json`, `R notes.json→data/z.json`, `R data/w.json→notes2.json`, `D data/old.json`, `A .env.example`, `A test/fixtures/data/y.json` | flags `.env`, `data/x.json`, `data/z.json`, `notes2.json` | deletion passes; exit 1 lists paths |
| E01-REQ-15 | Secret in tree | temp dir with gitleaks' README sample `cafebabe:deadbeef` line | scan script exits non-zero | test skips locally when gitleaks is absent, never in CI |
| INV-1 | Decimal amounts | `0.1+0.2`, `19.99`, `-1025.34`, card `103.81` | `30`, `1999`, `-102534`, `-10381`, all integers | NaN/non-number → `null` |
| INV-3 | Bill payment, own transfer | fatura on checking and on card; `04000000` transfer out and in | `pagamento_fatura` / `transferencia_interna` | — |
| INV-4 | Refund, yield | card `ESTORNO`; `03060000` and "Rendimento" credit | `estorno` (positive, reduces spending); `rendimento` (not `receita`) | — |
| INV-17 | Pix from other partner's CPF into C6 | `05070000`, +500, "Pix recebido" | `receita` | if red today, pin as second E04 gap |
| INV-17 | Same-person deposit Inter→C6 | `04000000`, +500 | `transferencia_interna` in test "known gap INV-17, fixed by E04" | — |

</frozen-after-approval>

## Code Map

- `src/classificar.js` -- `paraCentavos` (Math.round ×100), `natureza()` decides `pagamento_fatura`/`estorno`/`rendimento`/`transferencia_interna`/`gasto`/`receita`; `classificar(t, conta)` flips sign on `CREDIT`. Read-only for this story.
- `src/assinaturas.js` -- pure; already 100% line coverage with today's tests. Read-only.
- `src/index.js:121-171` -- SQL sums by `natureza`: income = `receita` only, spending = `gasto` minus `estorno`. This is why asserting `natureza` proves the money rules.
- `test/classificar.test.js` -- 10 tests, helpers `tx()`, `CONTA`, `CARTAO`. Unchanged.
- `package.json` -- no runtime deps; CI needs no `npm ci`.
- `.gitignore` -- already ignores `.env`, `.dev.vars`, `data/`, `.wrangler/`.
- Coverage baseline today: 100% lines for both files in scope.

## Tasks & Acceptance

**Execution:**
- [x] `scripts/guarda-arquivos-privados.mjs` -- export `ehCaminhoPrivado(p)` (strip leading `./`/`../`; equal `.env`/`.dev.vars` or prefix `data/`/`.wrangler/`), `privadosNoDiff(nameStatusText)` (`git diff --name-status -M`; skip `D`; for `R`/`C` flag the new path when either side is private), `leiturasPrivadas(fonte)` (string literals); CLI `--diff <base>` and `--testes` exit 1 listing paths -- E01-REQ-05b, -06
- [x] `test/guarda-arquivos-privados.test.js` -- matrix rows REQ-05b and REQ-06 from synthetic strings -- proves the guard
- [x] `scripts/varrer-segredos.mjs` -- run `gitleaks dir --no-banner --redact <dir>` (default `.`), pass exit code through -- single command for CI and test (E01-REQ-15)
- [x] `test/varrer-segredos.test.js` -- writes the sample line (assembled from pieces) into a temp dir, expects non-zero; `skip` when gitleaks missing and `CI` unset -- E01-REQ-15
- [x] `test/regras-dinheiro.test.js` -- INV-1/3/4/17 rows, titles start with the REQ ID; known-gap title contains "known gap INV-17, fixed by E04" -- E01-REQ-07a–g
- [x] `package.json` -- add `test:coverage` (built-in coverage, include the two files, `--test-coverage-lines=70`) -- E01-REQ-03, -04
- [x] `.github/workflows/ci.yml` -- `pull_request` to `develop`,`main`; one job `testes` with `timeout-minutes: 5`; checkout (fetch-depth 0), setup-node pinned `22.22.3`, guard `--diff origin/${base_ref}` and `--testes`, install gitleaks 8.30.1 with checksum check, scan, coverage teed into `$GITHUB_STEP_SUMMARY` -- E01-REQ-01, -02, -03, -04, -06, -12, -15
- [x] `docs/test-strategy.md` -- levels, tools (OQ-4), coverage scope, traceability table for every REQ and INV-1/3/4/17, known gaps naming E04, how to run -- E01-REQ-13

**Acceptance Criteria:**
- E01-REQ-01/-02: WHEN a throwaway PR adds a failing test, the `testes` check shall be red; the PR is then closed and its branch deleted.
- E01-REQ-03: WHEN the suite passes in CI, the job summary shall show the line coverage of both files.
- E01-REQ-04: WHEN a throwaway PR raises the floor above current coverage, the check shall be red.
- E01-REQ-12: The CI job shall finish in under 5 minutes.
- E01-REQ-14: WHEN the owner says "sim", `develop` and `main` shall require the `testes` check before merge (owner-approved settings change).

## Implementation Notes

- 2026-12-14: all Execution tasks done in five commits on `story/e01-1-ci-money-rules`. `npm test`: 23 tests, 22 pass, 1 skipped (E01-REQ-15, gitleaks not installed locally; with `CI=1` it fails instead of skipping, as intended). `npm run test:coverage`: 100% lines on both files; a floor check with a partial-coverage test exits 1 ("57.97% line coverage does not meet threshold of 70%"). Guard `--testes` and `--diff origin/develop` exit 0; a temp test reading `data/x.json` makes `--testes` exit 1.
- E01-REQ-07f passes on today's code, so no second E04 gap was needed.
- gitleaks SHA-256 for `gitleaks_8.30.1_linux_x64.tar.gz` pinned from the release's `checksums.txt`.
- The REQ-15 test also splits the sidekiq variable name, since the gitleaks rule matches the name plus the key.
- Blocked: pushing failed because the local `gh` token lacks the `workflow` scope (GitHub refuses to create `.github/workflows/ci.yml`). The owner must run `gh auth refresh -s workflow` (or push themselves); then the PR, the CI run, the throwaway PRs (REQ-01/02, REQ-04) and branch protection (REQ-14, after "sim") remain.

## Plan Change Log

## Review Triage Log

**Pass 1 (quick lens):** high 1, medium 3, low 5, false 2, maybe-false 0; 1 deferred.

| # | Finding | Verdict | Route | Evidence / action |
|---|---------|---------|-------|-------------------|
| 1 | CI-dependent ACs (REQ-01/02/03/04/12/14) unmet | false | reject | Not a code defect: they need the push, the PR and the owner's "sim"; tracked in step 5. |
| 2 | REQ-15 never run against real gitleaks | false | reject | Not a code defect; first real run is CI, required before done. |
| 3 | REQ-15 test passes on a gitleaks crash | medium | patch | gitleaks exits 1 on fatal errors too; assert exit 1 and "leaks found". |
| 4 | Coverage floor is aggregate, not per file | low | patch | Node compares totals; REQ-04 reads "coverage of the files in scope", so aggregate holds; doc now says so. |
| 5 | Quoted non-ASCII paths pass the guard | high | patch | Default core.quotePath wraps `data/extrato-março.json` in quotes; run git with core.quotePath=false. |
| 6 | Net diff misses add-then-delete in one PR | medium | patch | Merge commits keep the PR's commits; check each commit with `git log --name-status`. Secret history gap is the owner's dir-mode choice: documented as a known gap. |
| 7 | `--testes` misses `'data'`, `'.wrangler'`, nested exempt name | low | patch | Direct: flag bare `data`/`.wrangler` literals; exempt by exact path. Backtick-in-comment false negative rejected (unlikely, complex fix). |
| 8 | REQ-05a presented as proven | low | patch | Doc reworded: policy, partly enforced by REQ-05b and review. |
| 9 | 07f has no sender CPF | low | patch | Added synthetic payer with CPF. |
| 10 | Second INV-17 cause ("Pagamento recebido" into C6) unpinned | medium | patch | Confirmed at `src/classificar.js` natureza(); added second known-gap test naming E04. |
| 11 | Comments in English vs AGENTS.md "comments in Portuguese" | low | defer | Owner's session brief asks for English comments; reconciling needs an AGENTS.md edit. |
| 12 | OKR-6/OKR-8 not in strategy | low | patch | Added an OKRs section. |

## Design Notes

One job keeps one required check name for branch protection. The REQ-15 sample key must never appear literally in a committed file, or the repo scan would flag itself: build it as `'cafebabe' + ':' + 'deadbeef'`. Guard parsing is tab-split: `R100\told\tnew`.

## Verification

**Commands:**
- `npm test` -- expected: all pass (10 existing + new)
- `npm run test:coverage` -- expected: pass, ≥70% lines on both files
- `node scripts/guarda-arquivos-privados.mjs --testes` -- expected: exit 0
- CI run on the PR -- expected: green, summary shows coverage, under 5 minutes

**Manual checks (if no CLI):**
- Throwaway PRs for REQ-01/02 and REQ-04 show red checks; branch protection lists `testes` as required.
