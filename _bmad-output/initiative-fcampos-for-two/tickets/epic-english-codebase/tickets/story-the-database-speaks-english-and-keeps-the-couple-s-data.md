---
id: 4
type: story
title: "The database speaks English and keeps the couple's data"
parent: epic-english-codebase
covers: [E02-REQ-01, E02-REQ-02, E02-REQ-03, E02-REQ-04, E02-REQ-05, E02-REQ-06, E02-REQ-07, E02-REQ-08, E02-REQ-09, E02-REQ-12, E02-REQ-13, E02-REQ-14, E02-REQ-15, E02-REQ-16]
okrs: [OKR-6, OKR-8]
invariants: [INV-1, INV-3, INV-4, INV-7, INV-8, INV-11, INV-14, INV-17]
context: [_bmad-output/initiative-fcampos-for-two/tickets/epic-english-codebase/naming-map.md, docs/test-strategy.md, _bmad-output/initiative-fcampos-for-two/plan-e01-test-gaps-before-e02.md, migrations/0001_inicial.sql, migrations/0002_assinaturas_ignoradas.sql]
after: [3]
refined: true
hitl: true
risk: high
---

# The database speaks English and keeps the couple's data

## Description

Tables, columns, stored values and JSON fields use English names, and a migration carries over every row and every edit the couple made. The owner backs up and migrates the local database.

## Requirements

- **E02-REQ-01d — Last names in English:** The repository shall hold no Portuguese identifier, code file name or code comment outside the exceptions in the naming map.
- **E02-REQ-02d — Data names:** The database, the server, the API and the screens shall use the names in the naming map's sections marked "story 4".
- **E02-REQ-03c — Same screens:** WHEN a screen opens on a migrated database, FCampos shall show the same Portuguese text and amounts as before the migration.
- **E02-REQ-03d — Saved view reset:** IF a browser holds an old or unknown saved view, THEN FCampos shall open with all accounts and an active "Tudo" button.
- **E02-REQ-04c — Same classification:** WHEN the same synthetic data is synced, the sync shall store the same amounts, dates and kinds as before, under the new names.
- **E02-REQ-05a — Rows survive:** WHEN the migration runs on a filled database, the migration shall keep the row count and every unrenamed value of every table.
- **E02-REQ-06a — Edits survive the migration:** WHEN the migration runs, the migration shall keep every value stored in a user-owned column, card owner or ignored subscription.
- **E02-REQ-06b — Edits survive the next sync:** WHEN a sync follows the migration, the sync shall keep the same edits.
- **E02-REQ-07a — Kinds translated:** WHEN the migration runs, the migration shall translate all six stored kinds on every row, including rows older than the 45-day window.
- **E02-REQ-07b — Views translated:** WHEN the migration runs, the migration shall translate the stored view of every account.
- **E02-REQ-07c — New accounts personal:** WHEN a sync adds an account, the database shall store its view as `personal`.
- **E02-REQ-08a — Failed migration:** IF the migration fails partway, THEN the database shall keep its previous tables, columns and rows.
- **E02-REQ-09a — Applied migrations untouched:** The repository shall keep `0001_inicial.sql` and `0002_assinaturas_ignoradas.sql` unchanged in name and content.
- **E02-REQ-12e — Data tests kept:** The test suite shall hold every E01 test under the new data names, with its requirement and invariant IDs.
- **E02-REQ-12f — Known gaps kept:** The test suite shall keep the INV-8, INV-14 and INV-17 known-gap tests, each still naming E04 and asserting today's result in its new name.
- **E02-REQ-13c — Recorded breaks still caught:** IF a deliberate break that the E01 suite catches is applied to the renamed code, THEN the test suite shall fail.
- **E02-REQ-14d — Coverage kept:** The coverage check shall report each of the five business-rule files at 95% lines or more.
- **E02-REQ-15f — Checks green:** CI shall pass every check on this story's pull request without a change to what the checks accept.
- **E02-REQ-16d — Living documents:** `AGENTS.md`, `README.md`, the test strategy and the open epics, E04 included, shall cite the new data names.
- **E02-REQ-16h — Language rule retired:** `AGENTS.md` shall state that identifiers, comments and test titles are in English, without the rule that keeps Portuguese until E02.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Integer cents), `INV-3` (Not spending), `INV-4` (Refunds and yields), `INV-7` (Read only), `INV-8` (Partner's edit wins), `INV-11` (No session, no data), `INV-14` (Never fake zeros), `INV-17` (Partner deposits are income, pinned as a known gap)
- Must not change: screen text, category names, values partners typed, and the raw Pluggy data stored with each transaction.
- Must not change: classification results; a wrong result pinned for E04 stays wrong, under its new name.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-01d | The whole repository | Only the map's exceptions remain in Portuguese | Search with the map's old names; review in the PR |
| E02-REQ-02d | A database with every migration applied; every API answer | Tables, columns, values and fields match the map | Automated test |
| E02-REQ-03c | The five screens on one synthetic database, with each view selected (Tudo, Casa, Pessoal), before and after the migration | Identical visible text, "visão casa" and "visão pessoal" included | Text comparison in a scratch copy |
| E02-REQ-03d | A browser with `fcampos.visao` = `casa`, then with `fcampos.view` = `casa` | All accounts shown and "Tudo" active both times | By hand in a browser |
| E02-REQ-04c | The same synthetic sync on `develop` and on the branch | Same rows, once names are mapped | Comparison script outside the repository |
| E02-REQ-05a, -06a, -07a, -07b | Synthetic database at migration 0002: all six kinds, both views, rows from today and a year ago, every user-owned column filled, card owners, ignored subscriptions | Row counts, cents, dates and edits equal; kinds and views translated; monthly totals equal | Automated test |
| E02-REQ-06b, -07c | A sync after the migration, with one new account | Edits kept; the new account is `personal` | Automated test |
| E02-REQ-08a | A copy of the migration with a failing last statement, on a throwaway local D1 | Old tables, columns and rows intact | Wrangler, outside the repository |
| E02-REQ-09a | `git diff` against `develop` | No change to the two files | Command line |
| E02-REQ-12e, -12f, -13c | Test list; the breaks in the action A4 plan and those marked "mutation-checked" in the test strategy, each on its own | Same number of tests or more; every earlier test has a counterpart; expected values changed only by the naming map; at least one test red for each break | `npm test`; scratch copy of `src/` |
| E02-REQ-14d, -15f | The story's PR | Five files at 95% or more; all checks green | CI job summary |
| E02-REQ-16d, -16h | Living documents, the naming rule in `AGENTS.md` included | Every cited name exists | Search and review in the PR |

Verify: After the owner migrates the local database, row counts, three months of totals and a sample of partner edits match the values noted before. Someone other than the builder (a person or a separate agent session) chooses deliberate breaks of each invariant touched. Each break, applied on its own to a scratch copy of `src/`, turns at least one test red. The plan records every break as caught or missed, and a missed break is fixed or accepted with a reason.

## References

- parent — _bmad-output/initiative-fcampos-for-two/tickets/epic-english-codebase/epic-english-codebase.md, sections Requirements, Invariants, Notes
- naming map — _bmad-output/initiative-fcampos-for-two/tickets/epic-english-codebase/naming-map.md, sections Tables and columns, Stored values, JSON fields (story 4)
- test strategy — docs/test-strategy.md, sections Deliberate breaks, Traceability, Known gaps
- recorded breaks — _bmad-output/initiative-fcampos-for-two/plan-e01-test-gaps-before-e02.md, section Implementation Notes

## Notes

- Decision: 2026-12-29 — risk is high because the database holds edits that Pluggy cannot send again. The extra check beyond the criteria is a rehearsal by the owner on a copy of the local database, before the merge.
- Decision: 2026-12-29 — owner's steps (`hitl`), in this order. The plan gives the exact commands.
  1. Approve the plan.
  2. With today's code running, note the row counts, three months of totals and a few edits.
  3. Stop the dev server and copy `.wrangler/` to a folder outside the repository.
  4. Rehearse the migration on a second copy, before the merge. First check that its row counts match the notes: a wrong path makes Wrangler create an empty database and still report success.
  5. Approve the merge, update the local code, run `npm run db:migrate` and compare with the notes.
- Decision: 2026-12-29 — agents never open the real database. They run `db:migrate` and the dev server only in a scratch copy outside the repository, without `.dev.vars`. The migration file exists on the story's branch, so running either command in this folder would migrate the real data before the backup.
- Decision: 2026-12-29 — the owner migrates the real database only after this story merges. Older code does not run on the new names, so going back takes both: return to the previous commit, move the migrated `.wrangler/` away, and restore the copy.
- Decision: 2026-12-29 — the private-file guard rejects the lone string `'data'` in a test, and `data` is also the old date column. The migration test writes old column names inside SQL text or as object keys; the guard is not loosened.
- Decision: 2026-12-29 — tests apply migrations in two steps here: 0001 and 0002, then synthetic data, then the new file. The current helper applies every migration to an empty database and would not show data loss.
