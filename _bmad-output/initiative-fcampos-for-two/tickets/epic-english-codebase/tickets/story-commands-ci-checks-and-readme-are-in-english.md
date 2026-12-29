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
- **E02-REQ-02a — Command names:** The repository shall offer the commands and script files under the names in the naming map, section "Commands and files".
- **E02-REQ-12a — Check tests kept:** The test suite shall hold every E01 test of the guard, the secret scan and the coverage floor, with its requirement ID.
- **E02-REQ-14a — Same scope and floor:** The coverage check shall keep the five files in scope and the 70% floor.
- **E02-REQ-15a — Guard still blocks:** IF a pull request commit holds a private file, THEN CI shall fail the renamed check.
- **E02-REQ-15b — Failing test still blocks:** IF a test fails, THEN the branch protection of `develop` shall block the merge through the check named `tests`.
- **E02-REQ-15c — Changed checks still flagged:** WHEN a pull request changes a check script under its new name, CI shall show the warning about changed checks.
- **E02-REQ-16a — Living documents:** `AGENTS.md`, the test strategy and the decision records shall cite the new command, script and check names.
- **E02-REQ-17a — English README:** `README.md` shall present all its current content in English.

## Invariants & Boundaries

- Binding invariants: none; no money rule or data access changes.
- Must not change: what each check accepts and rejects, `npm test`, the 5-minute limit, the read-only access of `try-pluggy`, or its Portuguese terminal output.
- Must not change: files in `src/`, `public/` and `migrations/`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-01a | Scripts, their tests, workflow | No Portuguese identifier, file name or comment | Review in the PR |
| E02-REQ-02a | Each renamed command, except those that contact Pluggy | The command runs under its new name | Command line |
| E02-REQ-02a | `try-pluggy` | The file parses and sends only `POST /auth` and GET calls; the owner runs it if they wish | `node --check` and review |
| E02-REQ-12a, -14a | Test list before and after | Same number of tests; same requirement IDs; same five files and floor | `npm test`, `npm run test:coverage` |
| E02-REQ-15a, -15b | Throwaway PR with a failing test and a synthetic `.env.fake` file | The `tests` check is red and the merge is blocked | CI run, then close the PR |
| E02-REQ-15c | This story's PR | The warning lists the renamed scripts and workflow | CI job summary |
| E02-REQ-16a, -17a | Living documents | Every cited file and command exists; no content lost from the README | Search and review in the PR |

Verify: The story's pull request passes the check named `tests`, and a throwaway pull request with a failing test and a synthetic private file is red and cannot merge.

## References

- parent — _bmad-output/initiative-fcampos-for-two/tickets/epic-english-codebase/epic-english-codebase.md, sections Requirements, Invariants, Notes
- naming map — _bmad-output/initiative-fcampos-for-two/tickets/epic-english-codebase/naming-map.md, section Commands and files (story 1)
- test strategy — docs/test-strategy.md, sections Tools, Traceability, How to run

## Notes

- Decision: 2026-12-29 — owner's steps (`hitl`): approve the switch of the required check from `testes` to `tests` on `develop` and `main`, right before this story merges; and rename `PLUGGY_DIAS` to `PLUGGY_DAYS` in `.env`, only if that optional line is in use. Agents never open `.env`.
- Decision: 2026-12-29 — the guard script and its test are renamed in the same pull request. The guard on `develop` exempts its own test by exact path, so renaming only the test would turn CI red.
- Decision: 2026-12-29 — CI runs the guard as the base branch has it. In this one pull request the base has no file with the new name, so CI falls back to the pull request's own copy. The builder therefore also runs the guard from `develop` with `--diff` against the branch and records the result in the plan.
