# Test strategy

How FCampos proves its money rules and keeps private data out of the repository. Covers epic E01 (quality foundation): story 1 (money rules, repository guards, CI) and story 2 (the sync, the Pluggy client and the API).

## Levels

| Level | What it checks | Where |
| --- | --- | --- |
| Unit | Pure business rules: classification (`src/classificar.js`) and subscription detection (`src/assinaturas.js`) | `test/classificar.test.js`, `test/regras-dinheiro.test.js` |
| Integration | The sync (`src/sync.js`), the Pluggy client (`src/pluggy.js`) and the Worker API (`src/index.js`) against a local D1 with every migration applied and a recording fake of Pluggy; no network | `test/sync.test.js`, `test/pluggy.test.js`, `test/api.test.js`, helpers `test/ajuda-d1.js` and `test/ajuda-pluggy.js` |
| Repository guards | No private files in any commit of a PR, no private reads in tests, no secrets in the tree or in any commit of the PR | `scripts/guard-private-files.mjs`, `scripts/scan-secrets.mjs` and their tests |
| CI | Runs all of the above on every pull request to `develop` or `main` | `.github/workflows/ci.yml`, job `tests` |

Not covered yet: browser tests (E08); sign-in and sessions (E03).

## Tools (OQ-4, decided 2026-12-10)

- Runner: Node's built-in `node:test`; no test dependencies to install.
- Coverage: Node's built-in coverage (`--experimental-test-coverage`) with an lcov report, on Node 22.22.3 pinned in CI. `scripts/coverage.mjs` (`npm run test:coverage`) runs the tests and enforces the 70% line floor per file.
- Secret scanner: gitleaks v8.30.1, always through `scripts/scan-secrets.mjs`, which CI and the E01-REQ-15 tests both run. CI scans the tree (`gitleaks dir`) and every commit of the PR (`gitleaks git`, merges against their first parent), with `--ignore-gitleaks-allow` so a change cannot silence its own finding. CI installs it with a SHA-256 check.
- Local database: `node:sqlite` (Node 22.13+, no flag) behind `criarD1()` in `test/ajuda-d1.js`, which applies every file in `migrations/` in order and keeps D1's statement shape (`prepare().bind()` then `run`, `first`, `all`, and a transactional `batch`), so `src/` runs unchanged.
- Pluggy: `pluggyFalso()` in `test/ajuda-pluggy.js`, passed as `fetchImpl` (or as the global `fetch` in `test/api.test.js`). It records every request and can fail any call with a chosen HTTP status; `somenteLeitura()` asserts every request is `POST /auth` or a `GET`. No test reaches the network.

## Coverage scope

Line coverage is measured on the files listed in `SCOPE` in `scripts/coverage.mjs`: the five business-rule files `src/classificar.js`, `src/assinaturas.js`, `src/sync.js`, `src/pluggy.js` and `src/index.js` (pinned by the E01-REQ-04 test in `test/coverage.test.js`). Each file must reach 70% on its own, and a file missing from the report (no test imports it, or it was renamed) fails the run. The 429 retry in `src/pluggy.js` waits real seconds and is not tested. The CI job summary shows the coverage table and the per-file result for every run.

## Test data

Tests use synthetic data only, built in the test files. They never read `.env`, `.dev.vars`, `data/` or `.wrangler/`; the private-path guard fails CI if a test source names one of those paths. The E01-REQ-15 sample key is assembled at test time in a temporary directory and never committed.

## Deliberate breaks

Line coverage shows that a line ran, not that a test would notice it going wrong: in E01, 24 of 43 deliberate breaks left a suite with over 95% line coverage green. Every story that adds or changes tests of an invariant therefore carries this line in its `Verify`:

> Someone other than the builder (a person or a separate agent session) chooses deliberate breaks of each invariant touched. Each break, applied on its own to a scratch copy of `src/`, turns at least one test red. The plan records every break as caught or missed, and a missed break is fixed or accepted with a reason.

The builder may add breaks of its own, but they do not replace the independent ones. This is not a mutation-testing score; that needs a tool (retrospective action A8).

## Traceability

| ID | Requirement | Proven by |
| --- | --- | --- |
| E01-REQ-01 | Suite runs on every PR to `develop`/`main` | `.github/workflows/ci.yml` (`pull_request`, job `tests`); throwaway PR check |
| E01-REQ-02 | A failing test turns the check red | `npm run test:coverage` exit code in job `tests`; throwaway PR with a failing test |
| E01-REQ-14 | Red check blocks merge | Branch protection of `develop` and `main` requires `tests` (owner-approved setting) |
| E01-REQ-03 | Coverage published | "Coverage summary" step writes the coverage table to the job summary |
| E01-REQ-04 | 70% line floor | `scripts/coverage.mjs` (per file); `test/coverage.test.js`: "E01-REQ-03: …" tests and "E01-REQ-04 OKR-6: the coverage scope is the five business-rule files…"; throwaway PR with tests removed |
| E01-REQ-05a | Synthetic fixtures only | A policy (Test data section above), not fully automated: enforced in part by the E01-REQ-05b guard and otherwise by PR review |
| E01-REQ-05b | No private reads in tests | `test/guard-private-files.test.js`: "E01-REQ-05b: …" tests; CI runs `--tests` with the base branch's copy of the guard |
| E01-REQ-06 | No private files in a PR | `test/guard-private-files.test.js`: "E01-REQ-06: …" tests; the script tests run it against temporary repositories; CI runs the base branch's copy with `--diff origin/<base>`, which checks every commit of the PR, merge commits against their first parent |
| E01-REQ-15 | No secrets | `test/scan-secrets.test.js`: "E01-REQ-15: …" tests (tree, and a key added then removed in history); CI runs the same script on the tree and on the PR's commits |
| E01-REQ-07a | Integer cents | `test/regras-dinheiro.test.js`: "E01-REQ-07a INV-1: …" (two tests) |
| E01-REQ-07b | Bill payments | `test/regras-dinheiro.test.js`: "E01-REQ-07b INV-3: …" |
| E01-REQ-07c | Own transfers, investment applications and redemptions | `test/regras-dinheiro.test.js`: "E01-REQ-07c INV-3: …" (two tests; the second classifies investments by `operationType` alone) |
| E01-REQ-07d | Refunds | `test/regras-dinheiro.test.js`: "E01-REQ-07d INV-4: …" |
| E01-REQ-07e | Yields | `test/regras-dinheiro.test.js`: "E01-REQ-07e INV-4: …" |
| E01-REQ-07f | Incoming Pix into C6 defaults to income (the sender is not read yet) | `test/regras-dinheiro.test.js`: "E01-REQ-07f INV-17: …" |
| E01-REQ-07g | INV-17 gap pinned | `test/regras-dinheiro.test.js`: the two "E01-REQ-07g INV-17: … (known gap INV-17, fixed by E04)" tests |
| E01-REQ-08a | The sync only reads from Pluggy | `test/sync.test.js`: "E01-REQ-08a/b INV-7: …" (exact request sequence) and `somenteLeitura()` in every sync test; `test/api.test.js`: "E01-REQ-08 INV-7: …" (sync route and cron); `test/pluggy.test.js`: "E01-REQ-08a INV-7: …" |
| E01-REQ-08b | Every request is `POST /auth` or `GET` | `somenteLeitura()` in `test/ajuda-pluggy.js`, called by every test in `test/sync.test.js` that reaches Pluggy (the no-item test asserts no request at all), by two tests in `test/pluggy.test.js` (non-2xx response, cursor repeat) and by "E01-REQ-08 INV-7: …" in `test/api.test.js` |
| E01-REQ-09a/b | A sync keeps the partner's edits and updates Pluggy's columns | `test/sync.test.js`: "E01-REQ-09a/b INV-8: …"; the two "E01-REQ-09b INV-8: …" tests (a re-synced transaction, account or item row equals a first sync of the same data, in every column that comes from Pluggy) |
| E01-REQ-09c | Pending transaction posted under a new id | `test/sync.test.js`: "E01-REQ-09c INV-8: … (known gap INV-8, fixed by E04)" |
| E01-REQ-10a | HTTP 500 on transactions keeps stored data | `test/sync.test.js`: "E01-REQ-10a/e INV-14: HTTP 500 on GET /v2/transactions …" |
| E01-REQ-10b | HTTP 500 on page 2 keeps stored data | `test/sync.test.js`: "E01-REQ-10b/e INV-14: HTTP 500 on GET /v2/transactions?after=p1 …" |
| E01-REQ-10c | HTTP 500 on `/auth` or `/accounts` keeps stored data | `test/sync.test.js`: the two "E01-REQ-10c/e INV-14: …" tests |
| E01-REQ-10d | Empty successful response | `test/sync.test.js`: "E01-REQ-10d INV-14: … (known gap INV-14, fixed by E04)" |
| E01-REQ-10e | A failed sync is recorded | Every "E01-REQ-10…/e" test checks the last `sincronizacoes` row (`ok = 0`, `erro` names the call and the status); `test/sync.test.js`: "E01-REQ-10e: a sync with no configured item …" |
| E01-REQ-11a | With a token set, no token, no data | `test/api.test.js`: "E01-REQ-11a INV-11: …" (no header, wrong token, other scheme, raw token, lowercase scheme, from localhost too, on every data route, every write route and `POST /api/sincronizar`; a refused write changes nothing and a refused sync calls no Pluggy; right token gets data) |
| E01-REQ-11b | With no token set, only localhost | `test/api.test.js`: "E01-REQ-11b INV-11: …" (every data route, every write route and `POST /api/sincronizar` refused off localhost) and the two "E01-REQ-11b: positive control, …" tests (read and write routes on localhost) |
| E01-REQ-12 | Under 5 minutes | `timeout-minutes: 5` on job `tests`; CI run log |
| E01-REQ-13 | Strategy and traceability | This document |

Three behaviors have no E01 requirement and are tested because E02 renames the sync code: an account with more transactions than one write batch (50) is stored whole; every connected item is read, not only the first; and an item with an expired authorization does not stop the items after it (`test/sync.test.js`: the three "Sync: …" tests).

| Invariant | Proven by |
| --- | --- |
| INV-1 Integer cents | E01-REQ-07a tests; also "conta: saída negativa vira gasto…" and "cartão: compra positiva vira saída…" in `test/classificar.test.js` |
| INV-3 Not spending | E01-REQ-07b and E01-REQ-07c tests; also "pagamento de fatura não é gasto (conta e cartão)" in `test/classificar.test.js` |
| INV-4 Refunds and yields | E01-REQ-07d and E01-REQ-07e tests; also "cartão: estorno abate" and "rendimentos e transferência para mim mesmo ficam separados" |
| INV-7 Read only | E01-REQ-08a/b tests; mutation-checked: a client `POST` to `/items/…` turns them red |
| INV-8 Partner's edit wins | E01-REQ-09a/b and E01-REQ-09b tests; one E01-REQ-09c known-gap test; mutation-checked: overwriting `observacao` or `visao` on sync, or leaving any Pluggy column out of the transaction, account or item update, turns them red |
| INV-11 No session, no data | E01-REQ-11a and E01-REQ-11b tests; mutation-checked: a substring token match or a prefix host match, or a write route that skips authorization, turns them red |
| INV-14 Never fake zeros | E01-REQ-10a to E01-REQ-10c tests (exact before/after snapshots, with a stored `PENDING` row, a later sync date and changed Pluggy data); "E01-REQ-10 INV-14: the pending clean-up stays inside …"; one E01-REQ-10d known-gap test; mutation-checked: zeroing balances, deleting a row, running the pending clean-up on failure, rewriting an account before `/accounts`, or dropping the clean-up's account or date filter turns them red |
| INV-3, INV-4 in the monthly sums | `test/api.test.js`: "E01-REQ-07 INV-3 INV-4: monthly sums …" runs `/api/resumo` on the real query: income is `receita`, spending is `gasto` − `estorno`, yields, bill payments and own transfers stay out; "… the previous month in /api/resumo …" proves the same for the previous month's spending, which a separate query computes |
| INV-17 Partner deposits are income | E01-REQ-07f (passes today); two E01-REQ-07g known-gap tests: same-person deposit (`transferencia_interna`) and "Pagamento recebido" Pix into C6 (`pagamento_fatura`) |

## Known gaps

- **INV-17, fixed by E04.** Today `natureza()` treats any transfer Pluggy tags as same-person (category `04000000`) as `transferencia_interna`, so a deposit from the owner's own account at another bank into the shared account counts as neither income nor spending. The test "E01-REQ-07g INV-17: … (known gap INV-17, fixed by E04)" asserts today's wrong value. E04's fix may not turn it red: the test does not pass the household accounts that E04's rule needs, so E04 must update the test to pass them and flip its expectation to `receita`. The test differs from E01-REQ-07c (XP to C6, both connected) only by the origin, so E04 must key its rule on the money coming from an account outside FCampos, not on the destination being C6.
- **INV-17, second cause, fixed by E04.** The `/pagamento recebido/` match in `natureza()` applies to every account type, so a Pix into C6 described "Pagamento recebido" becomes a bill payment. The test "E01-REQ-07g INV-17: a Pix into C6 described "Pagamento recebido" becomes pagamento_fatura (known gap INV-17, fixed by E04)" asserts today's `pagamento_fatura`; E04 must flip it to `receita`.
- **INV-8, fixed by E04.** When a pending transaction posts under a new id, the sync deletes the pending row (and the partner's edits on it) and inserts the posted one blank. "E01-REQ-09c INV-8: … (known gap INV-8, fixed by E04)" asserts today's behavior; E04 must flip it to carry the edits over.
- **INV-14, fixed by E04.** A successful but empty transactions response is trusted: stored pending rows in the window are deleted. "E01-REQ-10d INV-14: … (known gap INV-14, fixed by E04)" asserts today's behavior; E04 must flip it to keep them.
- **INV-14, not pinned yet, fixed by E04.** Three more paths lose stored data, and no test covers the loss: an incomplete transaction list is trusted as complete and stored pending rows are deleted; a transaction without an amount is stored as `0`, also over a correct amount; an account without a balance replaces the stored balance with `null`. E04 pins each one before fixing it (E04 epic, Notes).
- **Accounts are written before transactions are read.** On a transactions failure the account row has already been rewritten (`atualizado_em` moves); E01-REQ-10a and E01-REQ-10b check that it holds Pluggy's new balance and that nothing else in `contas` changed.
- **A PR can still edit the workflow that judges it.** The private-path guard runs from the base branch, and changes to the check scripts, workflows or gitleaks config are flagged in the run, but the workflow file itself comes from the PR. This guards against accidental loosening, not a hostile PR; review flagged changes before merging.
- **The guard falls back to the PR's own copy when the base branch has none under its name.** CI looks the guard up by file name. E02 story 1 renamed it to `scripts/guard-private-files.mjs`, so its own PR to `develop` runs the PR's copy and shows a warning. The first release PR to `main` does the same, because `main` has no guard yet under any name. Looking up the old name too would not help: the old guard exempts only its test's old path and fails on the renamed test. For both PRs, save the last guard reviewed before the rename (`git show 88364c0:scripts/guarda-arquivos-privados.mjs`) outside the repository and run it by hand with `--diff origin/<base>`.
- **Secrets committed before this story.** The PR history scan covers new commits only. Rotate any key that was ever committed.

## OKRs

- **OKR-6** is measured by the CI run: the coverage summary in each job (baseline before this story not measured; after story 2 every file in scope is at or above 95% lines; Passable is 70%, the enforced floor) and the job's run time under the 5-minute timeout.
- **OKR-8** is measured outside CI, by the two QA reviews at release: one by a human senior QA, still to be chosen by the owner, and one by the BMad agents. Neither has been held.

### Who wrote the pull request reviews

Of PRs #1 to #13, seven have a review: #2, #3, #6, #10, #11, #12 and #13. AI agent sessions (Claude) wrote all seven at the owner's request. GitHub shows them under the owner's account, and only the one on PR #11 says so in its text. None counts as the human review of OKR-8.

## How to run

```sh
npm test                                             # all tests (Node 22.13+, for node:sqlite)
npm run test:coverage                                # tests + coverage with the 70% floor (Node 22.13+)
node scripts/guard-private-files.mjs --tests         # private reads in test sources
node scripts/guard-private-files.mjs --diff develop  # private paths in each commit since develop
node scripts/scan-secrets.mjs <dir>                  # secret scan of a tree (needs gitleaks on PATH)
node scripts/scan-secrets.mjs --git develop..HEAD    # secret scan of each commit since develop
```

The E01-REQ-15 tests are skipped locally when gitleaks is not installed; in CI (`CI` set) it fails instead of skipping. Do not run the secret scan on the repository root locally without reason: it reads the git-ignored `.env` and `.dev.vars` too (findings are redacted).
