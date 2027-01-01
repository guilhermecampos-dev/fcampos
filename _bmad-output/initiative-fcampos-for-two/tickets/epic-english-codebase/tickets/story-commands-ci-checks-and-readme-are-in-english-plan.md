---
title: 'Commands, CI checks and README are in English'
type: refactor
ticket: '1'
created: '2026-12-30'
status: built
baseline_revision: '88364c0cfe2eef6cc63852f26605421bdbf129af'
route: full
route_source: auto
risk: medium
review: thorough
review_source: auto
lenses_ran: [blind-hunter, edge-case-hunter, verification-gap, intent-alignment]
review_loop_iteration: 0
context: [_bmad-output/initiative-fcampos-for-two/tickets/epic-english-codebase/naming-map.md, docs/test-strategy.md, .github/workflows/ci.yml]
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E02-REQ-01, E02-REQ-02, E02-REQ-12, E02-REQ-14, E02-REQ-15, E02-REQ-16, E02-REQ-17, OKR-6, OKR-8

**Problem:** The commands, the check scripts, their tests, the required CI check and the README are in Portuguese, so an outside reviewer cannot read how the project is run and checked.

**Approach:** Rename them to the naming map's names and translate the text, with no change to what each check accepts or rejects. Prove it with the same tests, before/after comparisons and two throwaway pull requests.

## Boundaries & Constraints

**Always:** Each commit passes `npm test`. The guard script and its test are renamed in the same commit. Local command runs happen in a scratch copy with no `.env` or `.dev.vars`, only after confirming that port 8787 is free: `npm run sync` calls that fixed port and could otherwise reach the owner's real server. Synthetic data only. The owner approves the first push and PR, the required-check switch, the throwaway PRs and the merge, each on its own.

**Never:** Change `src/`, `public/`, `migrations/`, `wrangler.toml` or the tests and helpers of `src/` (stories 2.2 to 2.4). Contact Pluggy. Open `.env`. Rewrite closed E01 records. Change `npm test`, the 5-minute limit, the five files in scope or the 70% floor.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E02-REQ-02a | New commands | `db:migrate`, then `sync` with the dev server up, in the scratch copy | Migrations apply; `sync` reaches the current Portuguese route | With no item configured, the sync answers an error and calls no one |
| E02-REQ-02a | `try-pluggy` | Old and new script against the same local fake server, with and without details | Identical terminal output; only `POST /auth` and GET requests | Same messages for 401, 404 and a non-JSON 500 |
| E02-REQ-12a, -14a | Test list | Before and after | 65 tests, same titles and IDs; same five files and floor | — |
| E02-REQ-15a | Private file | Throwaway PR adding a synthetic `.env.fake` | Guard step red, merge blocked | Close the PR and delete its branch |
| E02-REQ-15b | Failing test | Throwaway PR adding one failing test, after the switch | Test step red, merge blocked by `tests` | Close the PR and delete its branch |
| E02-REQ-15c | Changed checks | This story's PR | Warning lists the three renamed check scripts and the workflow | — |

</frozen-after-approval>

## Code Map

- `scripts/cobertura.mjs`, `scripts/guarda-arquivos-privados.mjs`, `scripts/varrer-segredos.mjs`, `scripts/testar-pluggy.mjs` -- rename per the map; Portuguese identifiers inside; `testar-pluggy` also has Portuguese comments.
- Guard: `TESTE_ISENTO` exempts its own test by exact path; it must become `test/guard-private-files.test.js`.
- `testar-pluggy.mjs`: the `bruto` key is printed when Pluggy answers with non-JSON text, so it is terminal output and stays. Keys of the JSON file saved in `data/` (`contas`, `transacoes`, `erro`) become English; nothing reads them.
- `test/ajuda-git.js`, `test/cobertura.test.js`, `test/guarda-arquivos-privados.test.js`, `test/varrer-segredos.test.js` -- rename; test titles are already in English. Keep `março.json`: it proves non-ASCII paths are caught.
- `.github/workflows/ci.yml` -- job `testes`; the changed-checks pattern `scripts/(guarda-|varrer-|cobertura)`; shell variables; script paths; `--testes`; `cobertura.txt`.
- `package.json`, `.env.example` (`PLUGGY_DIAS`), `.gitignore` -- commands, description, comments.
- `README.md` -- full translation; routes and `src/` names stay as they are today; screen names stay in Portuguese with an English gloss.
- `AGENTS.md` -- two commands and the language rule. `docs/test-strategy.md` -- script, test, flag and check names. `docs/decisions/` cites no name from this story; nothing to change.
- Branch protection of `develop` and `main` requires `testes` from GitHub Actions (app 15368); keep that app binding in the switch.

## Tasks & Acceptance

**Execution:**
- [x] `scripts/coverage.mjs`, `test/coverage.test.js`, `package.json`, `ci.yml` -- rename and translate the coverage check -- first complete path from command to CI
- [x] `scripts/guard-private-files.mjs`, `test/guard-private-files.test.js`, `test/helper-git.js`, `ci.yml` -- rename and translate the guard, `--tests` and the shared helper, in one commit
- [x] `scripts/scan-secrets.mjs`, `test/scan-secrets.test.js`, `ci.yml` -- rename and translate the secret scan
- [x] `scripts/try-pluggy.mjs`, `package.json`, `.env.example` -- rename and translate; `PLUGGY_DAYS`, `--details`
- [x] `.github/workflows/ci.yml` -- job `tests`, changed-checks pattern with the new names, English variables
- [x] `package.json`, `.gitignore`, `.env.example` -- `db:migrate`, `sync`, description, comments; ignored paths unchanged
- [x] `README.md` -- English, with every section, table row and step kept
- [x] `AGENTS.md`, `docs/test-strategy.md` -- new names; the language rule says what is already in English; record the release-PR fallback below
- [ ] Owner steps, in order (the implementer stops before this task: local commits only, no push, no GitHub change) -- push and PR; green `tests`; with no other PR open, switch the required check on `develop` and `main`; two throwaway PRs; close them; review and merge; the owner renames `PLUGGY_DIAS` to `PLUGGY_DAYS` in `.env` if that line is in use (the old name is now ignored and 90 days are used)

**Acceptance Criteria:**
- E02-REQ-01a: The scripts, their tests and the workflow shall hold no Portuguese identifier, file name or comment, apart from the `bruto` output key and synthetic data.
- E02-REQ-16a: Every file and command cited in the living documents shall exist.
- E02-REQ-17a: `README.md` shall keep every section, table row, step and command of the Portuguese version.
- E02-REQ-15: WHEN the guard from `develop` runs with `--diff` on this branch, it shall pass.
- OKR-6: Each of the five files shall stay at 95% lines or more.

## Implementation Notes

- 2026-12-30: the owner approved this plan in chat ("Aprovar e continuar").
- 2026-12-30: implemented locally in small commits, except `AGENTS.md`: the harness blocked the call that edited it, so `docs/test-strategy.md` is done and the two commands and the language rule in `AGENTS.md` are pending. Nothing was pushed.
- 2026-12-30, checks: `npm test` 65 tests, 63 pass, 0 fail, 2 skipped (no gitleaks locally), same titles as before; coverage 95.79% for `src/pluggy.js` and 100% for the other four; the guard from `develop` run by hand with `--diff origin/develop`: OK; the new guard with `--tests` and `--diff`: OK; ignored paths identical; `try-pluggy` against a local fake server: same terminal output and requests as the old script in 20 runs (10 scenarios, with and without details); `db:migrate` and `sync` ran in a scratch copy with no secrets.

- 2026-12-30, after review: patches applied by the coordinating session, not the implementer. The guard from `88364c0` was run by hand against `origin/develop` and `origin/main`.
- 2026-12-30: the owner allowed the `AGENTS.md` edit in chat ("Pode editar"); the two commands and the language rule are updated, which closes triage rows 1 and 2. A script confirmed that every command and file cited in the living documents exists, apart from the old guard path cited on purpose with its commit.

## Plan Change Log

## Review Triage Log

2026-12-30, pass 1, four lenses. Verdicts: 0 high, 8 medium, 13 low, 4 false, 0 maybe-false. The intent audit is descriptive; its divergences repeat rows 1, 4 and 5 or are the pending owner steps. Lines cited are those of the reviewed diff.

| # | Finding (lens) | Verdict | Route and evidence |
|---|---|---|---|
| 1 | `AGENTS.md` cites removed commands (all lenses) | medium | Pending task, not deferred: lines 28-29 confirmed by search. The edit was blocked by auto mode and waits for the owner. Required before merge |
| 2 | `AGENTS.md` language rule out of date (blind) | medium | Same pending task as 1 |
| 3 | Strategy tells the release PR to use `main`'s old guard, which does not exist (edge) | medium | Patched: `origin/main` holds only `scripts/testar-pluggy.mjs`; the note now names `88364c0` |
| 4 | CI warning says the base has no guard yet (blind, edge) | low | Patched: `develop` has it under the old name; the message now names the missing file and the manual run |
| 5 | `PLUGGY_DIAS` silently ignored (blind, gap, edge) | low | Patched in the owner steps. The rename is in the approved map and the `.env` edit is the owner's |
| 6 | `try-pluggy` has no repeatable test (gap) | medium | Deferred: true before this change too, and a new test would break the approved "65 tests" row |
| 7 | No test proves `--tests` can fail (gap) | medium | Deferred for the same reasons |
| 8 | Changed-checks pattern has no test (gap, blind) | medium | Deferred for the same reasons |
| 9 | Pattern misses `package.json` and the check tests (blind) | medium | Deferred: same reach as before |
| 10 | Manual run covers only `--diff` (blind) | low | Rejected: the old `--testes` fails on the renamed test by design; the new one is in the reviewed diff |
| 11 | Base-guard path under the new name unproven until a later PR (blind) | low | Rejected: true, and the next PR shows it by having no warning |
| 12 | Plan metadata set before the log was filled (blind) | false | The diff was taken while the review was running |
| 13 | Switch omits `main` and the "no other PR" rule (blind) | low | Patched in the owner steps |
| 14 | README gives Node 20.12 only (blind) | medium | Deferred: same text as before; `package.json` asks for 22.13 |
| 15 | README does not show how the project is checked (blind) | low | Deferred with 14: new content, not translation |
| 16 | README does not say why routes are in Portuguese (blind) | low | Rejected: new content that story 2.3 would remove |
| 17 | Subscription detector sentence hard to read (blind) | low | Patched |
| 18 | README and `.env.example` keep the couple's details (blind) | low | Deferred: already public in Portuguese; the wording is the owner's decision |
| 19 | Strategy says `tests` is required before the switch (intent) | false | The switch comes before the merge, so the text is true when it reaches `develop` |
| 20 | Non-numeric `PLUGGY_DAYS` (edge) | low | Deferred with 6: carried over from the old script |
| 21 | `Retry-After` as a date (edge) | low | Deferred with 6: carried over |
| 22 | More than 100 pages truncated silently (edge) | low | Deferred with 6: carried over |
| 23 | Null description aborts the run (edge) | low | Deferred with 6: carried over |
| 24 | Saved JSON keys change (intent) | false | Declared in the approved plan; nothing reads them |
| 25 | GitHub-side proof missing (intent) | false | Owner steps, not started by design |

## Design Notes

- **Guard fallback.** CI runs the base branch's guard, looked up by file name. This PR's base has no file with the new name, so CI uses the PR's copy and warns. The same happens on the first release PR to `main`, which has no guard under any name (corrected after review). Looking up the old name too is no fix: the old guard exempts only the old test path and would fail on the renamed test. For both PRs, run the guard from `88364c0` by hand with `--diff`.
- **Required-check switch.** From the first push until the switch, the PR shows `testes` as never reported. That is expected and is why the switch comes before the merge.

## Verification

**Commands:**
- `npm test` -- expected: 65 tests, 0 failures (the two secret-scan tests skip locally without gitleaks and run in CI)
- `npm run test:coverage` -- expected: five files `ok`, each at 95% or more
- `git show origin/develop:scripts/guarda-arquivos-privados.mjs` saved outside the repository, run with `--diff origin/develop` -- expected: OK
- `node scripts/guard-private-files.mjs --tests` -- expected: OK
- `git diff --stat origin/develop -- src public migrations wrangler.toml` -- expected: empty
- `git check-ignore` on the same sample paths before and after -- expected: identical
- Search of the living documents, scripts and workflow for every name in the map's "Today" column -- expected: no match

**Manual checks:**
- Old and new README side by side: nothing lost.
- CI job summary: warning and coverage table present, run under 5 minutes.

**GitHub results (2026-12-30):**

| Proof | Result |
| --- | --- |
| CI on PR 15 (run 52759672132, commit `0f0f2f6`) | `tests` green in 14 s; 65 of 65 pass, none skipped; no secrets found; coverage unchanged |
| E02-REQ-15c, changed checks | The warning listed `ci.yml` and the three renamed check scripts; the expected guard fallback warning also appeared |
| Required check | Switched from `testes` to `tests` on `develop` and `main` with the owner's approval; no other protection setting changed; it applies to administrators too |
| E02-REQ-15a, private file (PR 16, run 52766224612) | Private-path guard step red, naming `.env.fake`; required check `tests` failed; closed without merging, branch deleted |
| E02-REQ-15b, failing test (PR 17, run 52766231954) | Test step red: only the throwaway test failed, the other 65 passed; required check `tests` failed; closed without merging, branch deleted |

Still open from the owner steps: the merge, and `PLUGGY_DAYS` in the owner's `.env` if that line is in use.
