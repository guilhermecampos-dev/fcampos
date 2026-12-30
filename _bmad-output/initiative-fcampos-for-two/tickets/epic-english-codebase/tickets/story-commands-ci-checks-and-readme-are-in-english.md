---
id: 1
type: story
title: "Commands, CI checks and README are in English"
parent: epic-english-codebase
covers: [E02-REQ-01, E02-REQ-02, E02-REQ-12, E02-REQ-14, E02-REQ-15, E02-REQ-16, E02-REQ-17]
okrs: [OKR-6, OKR-8]
context: [_bmad-output/initiative-fcampos-for-two/tickets/epic-english-codebase/naming-map.md, docs/test-strategy.md, .github/workflows/ci.yml]
after: [epic-quality-foundation]
refined: true
hitl: true
risk: medium
---

# Commands, CI checks and README are in English

## Description

The npm commands, the scripts behind the CI checks and their tests have English names, and README.md is in English. The owner approves the new name of the required check.

## Requirements

- **E02-REQ-01a — Check code in English:** The scripts, their tests and the CI workflow shall use English for every identifier, file name and comment.
- **E02-REQ-01e — Setup files in English:** The comments in `.env.example` and `.gitignore`, and the `package.json` description, shall be in English.
- **E02-REQ-02a — Command names:** The repository shall offer the commands and script files under the names in the naming map, section "Commands and files".
- **E02-REQ-12a — Check tests kept:** The test suite shall hold every E01 test of the guard, the secret scan and the coverage floor, with its requirement ID.
- **E02-REQ-14a — Same scope and floor:** The coverage check shall keep the five files in scope and the 70% floor.
- **E02-REQ-15a — Guard still blocks:** IF a pull request commit holds a private file, THEN CI shall fail the renamed check.
- **E02-REQ-15b — Failing test still blocks:** IF a test fails, THEN the branch protection of `develop` shall block the merge through the check named `tests`.
- **E02-REQ-15c — Changed checks still flagged:** WHEN a pull request changes a check script under its new name, CI shall show the warning about changed checks.
- **E02-REQ-16a — Living documents:** `AGENTS.md`, the test strategy and the decision records shall cite the new command, script and check names.
- **E02-REQ-16e — Language rule:** The naming rule in `AGENTS.md` shall state which parts of the code are already in English.
- **E02-REQ-17a — English README:** `README.md` shall present all its current content in English.

## Invariants & Boundaries

- Binding invariants: none; no money rule or data access changes.
- Must not change: what each check accepts and rejects, `npm test`, the 5-minute limit, the read-only access of `try-pluggy`, or its Portuguese terminal output.
- Must not change: files in `src/`, `public/` and `migrations/`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-01a | Scripts, their tests, workflow | No Portuguese identifier, file name or comment | Review in the PR |
| E02-REQ-01e | `.env.example`, `.gitignore`, `package.json` | English text; the example names `PLUGGY_DAYS`; the ignored paths are the same | Review in the PR |
| E02-REQ-02a | `db:migrate` and `sync` | Each runs under its new name | Command line, only in a scratch copy with synthetic data and no `.dev.vars` |
| E02-REQ-02a | `try-pluggy` | The file parses and sends only `POST /auth` and GET calls; the owner runs it if they wish | `node --check` and review |
| E02-REQ-12a, -14a | Test list before and after | Same number of tests; same requirement IDs; same five files and floor | `npm test`, `npm run test:coverage` |
| E02-REQ-15a | Throwaway PR that only adds a synthetic `.env.fake` file | The private-path guard step is red | CI run, then close the PR |
| E02-REQ-15b | Second throwaway PR that only adds a failing test, after the required check is switched to `tests` | The test step is red and the merge is blocked | CI run, then close the PR |
| E02-REQ-15c | This story's PR | The warning lists the renamed scripts and workflow | CI job summary |
| E02-REQ-16a, -16e, -17a | Living documents, the naming rule in `AGENTS.md` included | Every cited file and command exists; no content lost from the README | Search and review in the PR |

Verify: The story's pull request passes the check named `tests`, and two throwaway pull requests are red and cannot merge: one with a failing test, one with a synthetic private file.

## References

- parent — _bmad-output/initiative-fcampos-for-two/tickets/epic-english-codebase/epic-english-codebase.md, sections Requirements, Invariants, Notes
- naming map — _bmad-output/initiative-fcampos-for-two/tickets/epic-english-codebase/naming-map.md, section Commands and files (story 1)
- test strategy — docs/test-strategy.md, sections Tools, Traceability, How to run

## Notes

- Decision: 2026-12-29 — owner's steps (`hitl`): approve the switch of the required check from `testes` to `tests` on `develop` and `main`, when this story's own check is green and no other pull request is open; and rename `PLUGGY_DIAS` to `PLUGGY_DAYS` in `.env`, only if that optional line is in use. Agents never open `.env`.
- Decision: 2026-12-29 — two throwaway pull requests, because the guard step runs before the tests: with both faults in one, the tests never run. They branch from this story and run after the switch; before it, any pull request would look blocked only because `testes` never reports.
- Decision: 2026-12-29 — the guard script and its test are renamed in the same pull request. The guard on `develop` exempts its own test by exact path, so renaming only the test would turn CI red.
- Decision: 2026-12-29 — CI runs the guard as the base branch has it. In this one pull request the base has no file with the new name, so CI falls back to the pull request's own copy. The builder therefore also runs the guard from `develop` with `--diff` against the branch and records the result in the plan.
