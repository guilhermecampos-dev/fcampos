# Test strategy

How FCampos proves its money rules and keeps private data out of the repository. Covers epic E01 (quality foundation), story 1; story 2 extends it to the sync, the Pluggy client and the API.

## Levels

| Level | What it checks | Where |
| --- | --- | --- |
| Unit | Pure business rules: classification (`src/classificar.js`) and subscription detection (`src/assinaturas.js`) | `test/classificar.test.js`, `test/regras-dinheiro.test.js` |
| Repository guards | No private files in any commit of a PR, no private reads in tests, no secrets in the tree or in any commit of the PR | `scripts/guarda-arquivos-privados.mjs`, `scripts/varrer-segredos.mjs` and their tests |
| CI | Runs all of the above on every pull request to `develop` or `main` | `.github/workflows/ci.yml`, job `testes` |

Not covered yet: the sync, the Pluggy client and the API (story 2); browser tests (E08).

## Tools (OQ-4, decided 2026-12-10)

- Runner: Node's built-in `node:test`; no test dependencies to install.
- Coverage: Node's built-in coverage (`--experimental-test-coverage`) with an lcov report, on Node 22.22.3 pinned in CI. `scripts/cobertura.mjs` (`npm run test:coverage`) runs the tests and enforces the 70% line floor per file.
- Secret scanner: gitleaks v8.30.1, always through `scripts/varrer-segredos.mjs`, which CI and the E01-REQ-15 tests both run. CI scans the tree (`gitleaks dir`) and every commit of the PR (`gitleaks git`, merges against their first parent), with `--ignore-gitleaks-allow` so a change cannot silence its own finding. CI installs it with a SHA-256 check.
- Story 2's local database: `node:sqlite`.

## Coverage scope

Line coverage is measured on the files listed in `ESCOPO` in `scripts/cobertura.mjs`: today `src/classificar.js` and `src/assinaturas.js`. Each file must reach 70% on its own, and a file missing from the report (no test imports it, or it was renamed) fails the run. Story 2 adds `src/sync.js`, `src/pluggy.js` and `src/index.js`. The CI job summary shows the coverage table and the per-file result for every run.

## Test data

Tests use synthetic data only, built in the test files. They never read `.env`, `.dev.vars`, `data/` or `.wrangler/`; the private-path guard fails CI if a test source names one of those paths. The E01-REQ-15 sample key is assembled at test time in a temporary directory and never committed.

## Traceability

| ID | Requirement | Proven by |
| --- | --- | --- |
| E01-REQ-01 | Suite runs on every PR to `develop`/`main` | `.github/workflows/ci.yml` (`pull_request`, job `testes`); throwaway PR check |
| E01-REQ-02 | A failing test turns the check red | `npm run test:coverage` exit code in job `testes`; throwaway PR with a failing test |
| E01-REQ-14 | Red check blocks merge | Branch protection of `develop` and `main` requires `testes` (owner-approved setting) |
| E01-REQ-03 | Coverage published | "Coverage summary" step writes the coverage table to the job summary |
| E01-REQ-04 | 70% line floor | `scripts/cobertura.mjs` (per file); `test/cobertura.test.js`: "E01-REQ-03: …" tests; throwaway PR with tests removed |
| E01-REQ-05a | Synthetic fixtures only | A policy (Test data section above), not fully automated: enforced in part by the E01-REQ-05b guard and otherwise by PR review |
| E01-REQ-05b | No private reads in tests | `test/guarda-arquivos-privados.test.js`: "E01-REQ-05b: …" tests; CI runs `--testes` with the base branch's copy of the guard |
| E01-REQ-06 | No private files in a PR | `test/guarda-arquivos-privados.test.js`: "E01-REQ-06: …" tests; the script tests run it against temporary repositories; CI runs the base branch's copy with `--diff origin/<base>`, which checks every commit of the PR, merge commits against their first parent |
| E01-REQ-15 | No secrets | `test/varrer-segredos.test.js`: "E01-REQ-15: …" tests (tree, and a key added then removed in history); CI runs the same script on the tree and on the PR's commits |
| E01-REQ-07a | Integer cents | `test/regras-dinheiro.test.js`: "E01-REQ-07a INV-1: …" (two tests) |
| E01-REQ-07b | Bill payments | `test/regras-dinheiro.test.js`: "E01-REQ-07b INV-3: …" |
| E01-REQ-07c | Own transfers | `test/regras-dinheiro.test.js`: "E01-REQ-07c INV-3: …" |
| E01-REQ-07d | Refunds | `test/regras-dinheiro.test.js`: "E01-REQ-07d INV-4: …" |
| E01-REQ-07e | Yields | `test/regras-dinheiro.test.js`: "E01-REQ-07e INV-4: …" |
| E01-REQ-07f | Incoming Pix into C6 defaults to income (the sender is not read yet) | `test/regras-dinheiro.test.js`: "E01-REQ-07f INV-17: …" |
| E01-REQ-07g | INV-17 gap pinned | `test/regras-dinheiro.test.js`: the two "E01-REQ-07g INV-17: … (known gap INV-17, fixed by E04)" tests |
| E01-REQ-12 | Under 5 minutes | `timeout-minutes: 5` on job `testes`; CI run log |
| E01-REQ-13 | Strategy and traceability | This document |

| Invariant | Proven by |
| --- | --- |
| INV-1 Integer cents | E01-REQ-07a tests; also "conta: saída negativa vira gasto…" and "cartão: compra positiva vira saída…" in `test/classificar.test.js` |
| INV-3 Not spending | E01-REQ-07b and E01-REQ-07c tests; also "pagamento de fatura não é gasto (conta e cartão)" in `test/classificar.test.js` |
| INV-4 Refunds and yields | E01-REQ-07d and E01-REQ-07e tests; also "cartão: estorno abate" and "rendimentos e transferência para mim mesmo ficam separados" |
| INV-17 Partner deposits are income | E01-REQ-07f (passes today); two E01-REQ-07g known-gap tests: same-person deposit (`transferencia_interna`) and "Pagamento recebido" Pix into C6 (`pagamento_fatura`) |

## Known gaps

- **INV-17, fixed by E04.** Today `natureza()` treats any transfer Pluggy tags as same-person (category `04000000`) as `transferencia_interna`, so a deposit from the owner's own Inter or BRB account into C6 counts as neither income nor spending. The test "E01-REQ-07g INV-17: … (known gap INV-17, fixed by E04)" asserts today's wrong value; E04's fix turns it red, and E04 must then flip its expectation to `receita`. The test differs from E01-REQ-07c (XP to C6, both connected) only by the origin, so E04 must key its rule on the money coming from an account outside FCampos, not on the destination being C6.
- **INV-17, second cause, fixed by E04.** The `/pagamento recebido/` match in `natureza()` applies to every account type, so a Pix into C6 described "Pagamento recebido" becomes a bill payment. The test "E01-REQ-07g INV-17: a Pix into C6 described "Pagamento recebido" becomes pagamento_fatura (known gap INV-17, fixed by E04)" asserts today's `pagamento_fatura`; E04 must flip it to `receita`.
- **Monthly sums are not tested against the real query yet.** The money-rule tests pin `natureza` and `valor_centavos`; the sums in `src/index.js` (income = `receita`, spending = `gasto` − `estorno`) are proven by story E01-2's `node:sqlite` harness.
- **A PR can still edit the workflow that judges it.** The private-path guard runs from the base branch, and changes to the check scripts, workflows or gitleaks config are flagged in the run, but the workflow file itself comes from the PR. This guards against accidental loosening, not a hostile PR; review flagged changes before merging.
- **Secrets committed before this story.** The PR history scan covers new commits only. Rotate any key that was ever committed.

## OKRs

- **OKR-6** is measured by the CI run: the coverage summary in each job (baseline before this story not measured; today 100% lines on the scope; Passable is 70%, the enforced floor) and the job's run time under the 5-minute timeout.
- **OKR-8** is measured outside CI, by the two QA reviews at release.

## How to run

```sh
npm test                                           # all tests (Node 20.12+)
npm run test:coverage                              # tests + coverage with the 70% floor (Node 22.8+)
node scripts/guarda-arquivos-privados.mjs --testes # private reads in test sources
node scripts/guarda-arquivos-privados.mjs --diff develop # private paths in each commit since develop
node scripts/varrer-segredos.mjs <dir>             # secret scan of a tree (needs gitleaks on PATH)
node scripts/varrer-segredos.mjs --git develop..HEAD # secret scan of each commit since develop
```

The E01-REQ-15 tests are skipped locally when gitleaks is not installed; in CI (`CI` set) it fails instead of skipping. Do not run the secret scan on the repository root locally without reason: it reads the git-ignored `.env` and `.dev.vars` too (findings are redacted).
