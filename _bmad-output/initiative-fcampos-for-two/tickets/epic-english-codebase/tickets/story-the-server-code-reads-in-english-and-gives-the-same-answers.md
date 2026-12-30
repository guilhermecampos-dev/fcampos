---
id: 2
type: story
title: "The server code reads in English and gives the same answers"
parent: epic-english-codebase
covers: [E02-REQ-01, E02-REQ-02, E02-REQ-04, E02-REQ-12, E02-REQ-13, E02-REQ-14, E02-REQ-15, E02-REQ-16]
okrs: [OKR-6, OKR-8]
invariants: [INV-1, INV-3, INV-4, INV-7, INV-8, INV-11, INV-14, INV-17]
context: [_bmad-output/initiative-fcampos-for-two/tickets/epic-english-codebase/naming-map.md, docs/test-strategy.md, _bmad-output/initiative-fcampos-for-two/plan-e01-test-gaps-before-e02.md]
after: [1]
refined: true
hitl: false
risk: medium
---

# The server code reads in English and gives the same answers

## Description

Files, functions, comments and test titles of the sync, the Pluggy client, the classification rules and the API are in English. Stored data and API answers do not change.

## Requirements

- **E02-REQ-01b — Server code in English:** The files in `src/`, their tests and test helpers, and `wrangler.toml` shall use English for identifiers, file names, comments and test titles.
- **E02-REQ-02b — Server names:** The server code shall use the names in the naming map, section "Server files, functions and settings".
- **E02-REQ-04a — Same stored rows:** WHEN the same synthetic Pluggy data is synced, the sync shall store rows identical to those stored before this story.
- **E02-REQ-04b — Same answers:** WHEN the same request is sent, the API shall return the same status and body as before this story.
- **E02-REQ-12b — Rule tests kept:** The test suite shall hold every E01 test of `src/`, with its requirement and invariant IDs, asserting the same values.
- **E02-REQ-12c — Known gaps kept:** The test suite shall keep the INV-8, INV-14 and INV-17 known-gap tests, each still naming E04 and asserting today's result.
- **E02-REQ-13a — Recorded breaks still caught:** IF a deliberate break that the E01 suite catches is applied to the renamed code, THEN the test suite shall fail.
- **E02-REQ-14b — Coverage of renamed files:** The coverage check shall list `src/classify.js`, `src/subscriptions.js`, `src/sync.js`, `src/pluggy.js` and `src/index.js`, each at 95% lines or more.
- **E02-REQ-15d — Checks green:** CI shall pass every check on this story's pull request without a change to what the checks accept.
- **E02-REQ-16b — Living documents:** `AGENTS.md`, `README.md`, the test strategy, the decision records and the E04 epic shall cite the new file, function and helper names.
- **E02-REQ-16f — Language rule:** The naming rule in `AGENTS.md` shall state which parts of the code are already in English.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Integer cents), `INV-3` (Not spending), `INV-4` (Refunds and yields), `INV-7` (Read only), `INV-8` (Partner's edit wins), `INV-11` (No session, no data), `INV-14` (Never fake zeros), `INV-17` (Partner deposits are income, pinned as a known gap)
- Must not change: tables, columns, stored values, routes, parameters, JSON fields and messages shown to a person. They keep their Portuguese names until stories 3 and 4.
- Must not change: files in `public/` and `migrations/`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-01b, -02b | `src/`, tests, helpers, `wrangler.toml` | No Portuguese left except data names and the map's exceptions | Search and review in the PR |
| E02-REQ-04a | The same synthetic sync on `develop` and on the branch | Identical rows in every table, sync timestamps aside | Comparison script outside the repository |
| E02-REQ-04b | Every read route, a refused request and an unknown route, on both versions | Identical status and body | Comparison script outside the repository |
| E02-REQ-12b, -12c | Test list and expected values, before and after | Same number of tests and same IDs; no expected value changed | Review of the diff |
| E02-REQ-13a | The breaks in the action A4 plan and those marked "mutation-checked" in the test strategy, each on its own | At least one test red for each | Scratch copy of `src/` |
| E02-REQ-14b, -15d | The story's PR | Five new file names listed, each at 95% or more; all checks green | CI job summary |
| E02-REQ-16b, -16f | Living documents, the naming rule in `AGENTS.md` included | Every cited name exists | Search and review in the PR |

Verify: On the same synthetic data, stored rows and API answers are identical before and after, and every break in the E02-REQ-13a row still turns a test red. Someone other than the builder (a person or a separate agent session) chooses deliberate breaks of each invariant touched. Each break, applied on its own to a scratch copy of `src/`, turns at least one test red. The plan records every break as caught or missed, and a missed break is fixed or accepted with a reason.

## References

- parent — _bmad-output/initiative-fcampos-for-two/tickets/epic-english-codebase/epic-english-codebase.md, sections Requirements, Invariants, Notes
- naming map — _bmad-output/initiative-fcampos-for-two/tickets/epic-english-codebase/naming-map.md, section Server files, functions and settings (story 2)
- test strategy — docs/test-strategy.md, sections Deliberate breaks, Traceability, Known gaps
- recorded breaks — _bmad-output/initiative-fcampos-for-two/plan-e01-test-gaps-before-e02.md, section Implementation Notes

## Notes

- Decision: 2026-12-29 — this story touches the most lines, but no expected value in a test changes, so a reviewer can spot any difference in behavior. One commit per source file, each with the suite green, keeps the review in small steps.
- Decision: 2026-12-29 — the `bruto` field inside a Pluggy error detail stays until story 4: the sync stores it and returns it, so a rename here would break E02-REQ-04a and E02-REQ-04b.
- Decision: 2026-12-29 — a file missing from the coverage report fails the check, so each rename updates the coverage scope and its test in the same commit.
