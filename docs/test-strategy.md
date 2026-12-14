# Test strategy

How FCampos proves its money rules and keeps private data out of the repository. Covers epic E01 (quality foundation), story 1; story 2 extends it to the sync, the Pluggy client and the API.

## Levels

| Level | What it checks | Where |
| --- | --- | --- |
| Unit | Pure business rules: classification (`src/classificar.js`) and subscription detection (`src/assinaturas.js`) | `test/classificar.test.js`, `test/regras-dinheiro.test.js` |
| Repository guards | No private files in a PR, no private reads in tests, no secrets in the tree | `scripts/guarda-arquivos-privados.mjs`, `scripts/varrer-segredos.mjs` and their tests |
| CI | Runs all of the above on every pull request to `develop` or `main` | `.github/workflows/ci.yml`, job `testes` |

Not covered yet: the sync, the Pluggy client and the API (story 2); browser tests (E08).

## Tools (OQ-4, decided 2026-12-10)

- Runner: Node's built-in `node:test`; no test dependencies to install.
- Coverage: Node's built-in coverage (`--experimental-test-coverage`) with a 70% line floor (`--test-coverage-lines=70`), on Node 22.22.3 pinned in CI. Thresholds need Node 22.8 or later, so run `npm run test:coverage` on Node 22.
- Secret scanner: gitleaks v8.30.1 in directory mode (`gitleaks dir --no-banner --redact`), always through `scripts/varrer-segredos.mjs`, which CI and the E01-REQ-15 test both run. CI installs it with a SHA-256 check.
- Story 2's local database: `node:sqlite`.

## Coverage scope

Line coverage is measured and enforced on `src/classificar.js` and `src/assinaturas.js` only. Story 2 adds `src/sync.js`, `src/pluggy.js` and `src/index.js`. The CI job summary shows the coverage table for every run.

## Test data

Tests use synthetic data only, built in the test files. They never read `.env`, `.dev.vars`, `data/` or `.wrangler/`; the private-path guard fails CI if a test source names one of those paths. The E01-REQ-15 sample key is assembled at test time in a temporary directory and never committed.

## Traceability

| ID | Requirement | Proven by |
| --- | --- | --- |
| E01-REQ-01 | Suite runs on every PR to `develop`/`main` | `.github/workflows/ci.yml` (`pull_request`, job `testes`); throwaway PR check |
| E01-REQ-02 | A failing test turns the check red | `npm run test:coverage` exit code in job `testes`; throwaway PR with a failing test |
| E01-REQ-14 | Red check blocks merge | Branch protection of `develop` and `main` requires `testes` (owner-approved setting) |
| E01-REQ-03 | Coverage published | "Coverage summary" step writes the coverage table to the job summary |
| E01-REQ-04 | 70% line floor | `test:coverage` in `package.json` (`--test-coverage-lines=70`); throwaway PR raising the floor |
| E01-REQ-05a | Synthetic fixtures only | Test data section above; enforced by E01-REQ-05b |
| E01-REQ-05b | No private reads in tests | `test/guarda-arquivos-privados.test.js`: "E01-REQ-05b: …" tests; CI runs `--testes` |
| E01-REQ-06 | No private files in a PR | `test/guarda-arquivos-privados.test.js`: "E01-REQ-06: …" tests; CI runs `--diff origin/<base>` |
| E01-REQ-15 | No secrets | `test/varrer-segredos.test.js`: "E01-REQ-15: the secret scan fails on gitleaks' documented sample key"; CI runs the same script on the tree |
| E01-REQ-07a | Integer cents | `test/regras-dinheiro.test.js`: "E01-REQ-07a INV-1: …" (two tests) |
| E01-REQ-07b | Bill payments | `test/regras-dinheiro.test.js`: "E01-REQ-07b INV-3: …" |
| E01-REQ-07c | Own transfers | `test/regras-dinheiro.test.js`: "E01-REQ-07c INV-3: …" |
| E01-REQ-07d | Refunds | `test/regras-dinheiro.test.js`: "E01-REQ-07d INV-4: …" |
| E01-REQ-07e | Yields | `test/regras-dinheiro.test.js`: "E01-REQ-07e INV-4: …" |
| E01-REQ-07f | Deposit from the other partner | `test/regras-dinheiro.test.js`: "E01-REQ-07f INV-17: …" |
| E01-REQ-07g | INV-17 gap pinned | `test/regras-dinheiro.test.js`: "E01-REQ-07g INV-17: … (known gap INV-17, fixed by E04)" |
| E01-REQ-12 | Under 5 minutes | `timeout-minutes: 5` on job `testes`; CI run log |
| E01-REQ-13 | Strategy and traceability | This document |

| Invariant | Proven by |
| --- | --- |
| INV-1 Integer cents | E01-REQ-07a tests; also "conta: saída negativa vira gasto…" and "cartão: compra positiva vira saída…" in `test/classificar.test.js` |
| INV-3 Not spending | E01-REQ-07b and E01-REQ-07c tests; also "pagamento de fatura não é gasto (conta e cartão)" in `test/classificar.test.js` |
| INV-4 Refunds and yields | E01-REQ-07d and E01-REQ-07e tests; also "cartão: estorno abate" and "rendimentos e transferência para mim mesmo ficam separados" |
| INV-17 Partner deposits are income | E01-REQ-07f (passes today); E01-REQ-07g is the known-gap test |

## Known gaps

- **INV-17, fixed by E04.** Today `natureza()` treats any transfer Pluggy tags as same-person (category `04000000`) as `transferencia_interna`, so a deposit from the owner's own Inter or BRB account into C6 counts as neither income nor spending. The test "E01-REQ-07g INV-17: … (known gap INV-17, fixed by E04)" asserts today's wrong value; E04's fix turns it red, and E04 must then flip its expectation to `receita`. A related cause noted in the epic: the `/pagamento recebido/` match applies to every account type, so a Pix into C6 described "Pagamento recebido" becomes a bill payment.

## How to run

```sh
npm test                                           # all tests (Node 20.12+)
npm run test:coverage                              # tests + coverage with the 70% floor (Node 22.8+)
node scripts/guarda-arquivos-privados.mjs --testes # private reads in test sources
node scripts/guarda-arquivos-privados.mjs --diff develop # private paths changed against develop
node scripts/varrer-segredos.mjs <dir>             # secret scan (needs gitleaks on PATH)
```

The E01-REQ-15 test is skipped locally when gitleaks is not installed; in CI (`CI` set) it fails instead of skipping. Do not run the secret scan on the repository root locally without reason: it reads the git-ignored `.env` and `.dev.vars` too (findings are redacted).
