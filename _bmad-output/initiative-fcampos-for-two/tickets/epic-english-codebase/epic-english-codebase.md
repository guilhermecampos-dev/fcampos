---
type: epic
title: "English codebase"
parent: initiative-fcampos-for-two
covers: ['E02', 'CAP-8', 'CAP-2']
okrs: ['OKR-6', 'OKR-8']
invariants: [INV-1, INV-3, INV-4, INV-7, INV-8, INV-11, INV-14, INV-17]
sources: [_bmad-output/initiative-fcampos-for-two/initiative-fcampos-for-two.md, _bmad-output/initiative-fcampos-for-two/prd-fcampos-for-two/prd-fcampos-for-two.md]
companions: [_bmad-output/initiative-fcampos-for-two/tickets/epic-english-codebase/naming-map.md]
after: ['epic-quality-foundation']
refined: true
risk: high
---

# English codebase

## Description

The code, the API and the local database move from Portuguese to English names, so any reviewer can read them and later epics build on one vocabulary. FCampos behaves as before, and the screens stay in Portuguese. Source: PRD [Epic map, E02](../../prd-fcampos-for-two/prd-fcampos-for-two.md#epic-map). Every shared name is in the [naming map](naming-map.md).

## Outcome

Identifiers and comments are in English and the E01 suite still passes unchanged in meaning.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-6 | Line coverage of business-rule code in `src/` | 95% or more in every file, no mutation score (E01) | 70% | 85% | 95% plus a mutation-testing score | CI coverage report on every PR | S1, S2, S3, S4 |
| OKR-8 | Findings from two independent QA reviews at release | none held | No blocker in either | No blocker or major in either | Both recommend it as a portfolio reference | One session of each before release | S1, S2, S3, S4 |

## Invariants

Inherited from the parent. E02 changes none of them: each one holds, or stays pinned as a known gap for E04, exactly as E01 left it.

- **INV-1 — Integer cents:** FCampos shall store and compute every amount as integer cents.
- **INV-3 — Not spending:** FCampos shall exclude bill payments (fatura) and transfers between two connected accounts from spending and from income.
- **INV-4 — Refunds and yields:** FCampos shall subtract refunds (estorno) from spending and keep yields (rendimentos) out of income.
- **INV-7 — Read only:** FCampos shall never move money, pay a bill or write anything at a bank or at Pluggy.
- **INV-8 — Partner's edit wins:** IF a partner changed a transaction's category, assigned person or note, THEN the sync shall keep that change.
- **INV-11 — No session, no data:** IF a request has no valid session, THEN FCampos shall return no financial data.
- **INV-14 — Never fake zeros:** IF a bank or Pluggy is unavailable, THEN FCampos shall keep showing the last synced data instead of zeros or an empty screen.
- **INV-17 — Partner deposits are income:** FCampos shall count money that either partner moves into the shared account from an account outside FCampos as income, whatever the sending CPF.

## Requirements

- **E02-REQ-01 — English code:** The repository shall use English for every identifier, code file name and code comment, except where the naming map keeps Portuguese.
- **E02-REQ-02 — Agreed names:** FCampos shall use the naming map's names for commands, files, addresses, parameters, tables, columns, stored values and JSON fields.
- **E02-REQ-03 — Same screens:** FCampos shall show the same Portuguese text, category names and amounts on every screen as before the rename.
- **E02-REQ-04 — Same results:** WHEN the same Pluggy data is synced, FCampos shall store the same rows, amounts, dates and classifications as before, under the new names.
- **E02-REQ-05 — Rows survive:** WHEN the migration runs on an existing database, the migration shall keep every row and every value, apart from the renamed stored values.
- **E02-REQ-06 — Edits survive:** WHEN the migration runs, the migration shall keep every person, manual category, note, nickname, view, card owner and ignored subscription a partner set.
- **E02-REQ-07 — Old rows translated:** WHEN the migration runs, the migration shall translate the stored kind and view of every row, whatever its date.
- **E02-REQ-08 — Failed migration:** IF the migration fails partway, THEN the database shall keep its previous tables, columns and rows.
- **E02-REQ-09 — Applied migrations untouched:** The repository shall keep the name and content of every migration already applied.
- **E02-REQ-10 — Old routes gone:** IF a request with valid access uses an old Portuguese route, THEN the API shall answer 404 without financial data.
- **E02-REQ-11 — Old addresses safe:** IF a browser opens an old screen address, THEN FCampos shall show the Summary (Resumo) screen with its controls.
- **E02-REQ-12 (OKR-6) — Tests kept:** WHEN a story of this epic merges, the test suite shall still hold every E01 test, with its requirement and invariant IDs.
- **E02-REQ-13 (OKR-6) — Tests still catch faults:** IF a deliberate break that the E01 suite catches is applied to the renamed code, THEN the test suite shall fail.
- **E02-REQ-14 (OKR-6) — Coverage kept:** The coverage check shall measure the same five business-rule files under their new names, each at 95% lines or more.
- **E02-REQ-15 — Checks stay on:** CI shall run the private-file guard, the secret scan, the coverage floor and the required check on every pull request of this epic.
- **E02-REQ-16 (OKR-8) — Documents current:** WHEN a story of this epic merges, `AGENTS.md`, `README.md`, the test strategy, the decision records and open epics shall cite only names that exist.
- **E02-REQ-17 (OKR-8) — README in English:** The repository shall present `README.md` in English.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | Commands, CI checks and README are in English | E02-REQ-01, -02, -12, -14 to -17 | none (no money rule touched) | OKR-6, OKR-8 |
| **S2** | The server code reads in English and gives the same answers | E02-REQ-01, -02, -04, -12 to -16 | all eight | OKR-6, OKR-8 |
| **S3** | Screens and API addresses are in English and look the same | E02-REQ-01 to -03, -10 to -16 | INV-3, INV-4, INV-7, INV-8, INV-11 | OKR-6, OKR-8 |
| **S4** | The database speaks English and keeps the couple's data | E02-REQ-01 to -09, -12 to -16 | all eight | OKR-6, OKR-8 |

## Done when

- A search of the repository finds no Portuguese identifier, code file name or code comment outside the naming map's exceptions.
- Every E01 test passes under its new names, and the breaks in the action A4 plan and those marked "mutation-checked" in the test strategy each still turn a test red.
- The owner's local database runs on the new names, with the same row counts, monthly totals and partner edits as before.
- The five screens show the same Portuguese text and amounts as before, on the same synthetic database.
- CI ran every check on each pull request, with every business-rule file at 95% lines or more (OKR-6 stays at Good).
- `README.md` is in English, and no living document cites a name that no longer exists (OKR-8).

## Boundaries

- Non-goal: any change in behavior, including fixing the INV-8, INV-14 and INV-17 known gaps (E04 owns them; their tests keep asserting today's result).
- Non-goal: translating the screens, the category names or closed records.
- Non-goal: automated browser tests (E08) and the mutation-testing tool (retrospective action A8).
- Touch point: the owner's local database and `.env` — only the owner runs or edits them; agents never read them. In every story, agents run `db:migrate` and the dev server only in a scratch copy outside the repository, without `.dev.vars`.
- Touch point: branch protection of `develop` and `main` — the owner approves the required check's new name.

## References

- parent — _bmad-output/initiative-fcampos-for-two/initiative-fcampos-for-two.md, sections Capabilities, Invariants
- prd — _bmad-output/initiative-fcampos-for-two/prd-fcampos-for-two/prd-fcampos-for-two.md, sections Epic map (E02), Deferred decisions and risks (OQ-5)
- naming map — _bmad-output/initiative-fcampos-for-two/tickets/epic-english-codebase/naming-map.md
- test strategy — docs/test-strategy.md, sections Deliberate breaks, Traceability, Known gaps
- recorded breaks — _bmad-output/initiative-fcampos-for-two/plan-e01-test-gaps-before-e02.md, section Implementation Notes

## Notes

- Decision: 2026-12-29 — OQ-5 (translation depth) settled by the owner: everything moves to English, including API routes, JSON fields, tables, columns and stored values. The cost is lowest now: one local database exists, nothing is deployed, `public/app.js` is the only consumer of the API, and later epics add tables.
- Decision: 2026-12-29 — the owner chose English for the `npm` commands and the screen addresses, and an English `README.md`. Screen text and category names stay in Portuguese.
- Decision: 2026-12-29 — the local database is migrated in place by a new numbered file, not rebuilt from Pluggy: a rebuild would lose the partner's edits. A sync rewrites only the last 45 days, so the migration must translate the stored values of older rows itself, or they would drop out of every total.
- Decision: 2026-12-29 — migration approach checked on a throwaway local D1 with synthetic rows: renaming tables and columns kept rows, edits and foreign keys, and a migration that failed partway left the old tables and rows as they were. `RENAME COLUMN` keeps the old default (`'pessoal'`), so `view` needs a new column filled from `visao`.
- Decision: 2026-12-29 — no epic PRD, UX design or architecture document: the epic adds no behavior or screen, and the owner's answers settle the open question.
- Decision: 2026-12-29 — build order is S1, S2, S3, S4, one at a time, because neighboring stories touch the same files. S4 comes last although it carries the main risk: by then its pull request holds only the data names. If the epic stops early, each merged story still leaves a working app.
- Decision: 2026-12-29 — E02 finishes before another epic changes code. E03 does not depend on E02, but both would touch `src/index.js` and `public/`.
- Decision: 2026-12-29 — closed records keep the old names. After S1 and S2, the ticket trace of E01 will list its `context` files as missing; that is expected.
- Decision: 2026-12-29 — the owner approved the four stories, their order, the naming map, and the owner steps in S1 and S4. The split was checked by its author and the ticket scripts, not by a separate reviewer.
- Decision: 2026-12-29 — an independent agent session then reviewed the split and reported 14 findings. All were confirmed and fixed in the tickets and the naming map; the four stories, their order and the owner's decisions did not change.
