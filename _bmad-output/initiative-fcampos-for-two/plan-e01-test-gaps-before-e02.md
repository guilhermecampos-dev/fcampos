---
title: 'E01 action A4: close the five test gaps before E02'
type: chore
ticket: ''
created: '2026-12-22'
status: in-progress
baseline_revision: 'd46fd4f511292f84affcea247610fd899e99c7d8'
route: oneshot
route_source: auto
risk: low
review: ''
review_source: ''
lenses_ran: []
review_loop_iteration: 0
context: [docs/test-strategy.md]
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Five deliberate faults in `src/` leave the test suite green ([E01 retrospective, Test gaps before E02](tickets/epic-quality-foundation/epic-quality-foundation-retrospective.md#test-gaps-before-e02), finding F4). E02 renames all of `src/` and relies on this suite as its safety net.

**Approach:** Add one test for each fault, with synthetic data and no change to `src/`. Success signal: each fault, applied on its own to a scratch copy, turns at least one test red; `npm test` and `npm run test:coverage` pass with `src/` unchanged; the test strategy lists the new tests.

</frozen-after-approval>

## Implementation Notes

- **Route and risk:** the short route, because the change is under 100 lines of tests. Risk is low: nothing in the app's behavior changes. The owner approved action A4 and its start on 2026-12-22.
- **Tests added:** three in `test/sync.test.js`, one in `test/regras-dinheiro.test.js`, one in `test/api.test.js`. The helper `sincronizarCom` gained an optional list of item IDs.
- **Fault 2 is covered for every column, not only `natureza`:** the test compares the re-synced row with a first sync of the same data. A guard asserts that every Pluggy column changed, so a new column cannot be left out unnoticed.
- **Result of the faults (2026-12-22),** each applied on its own to a scratch copy, with the tests before and after this change:

| # | Fault | Tests before | Tests after |
| --- | --- | --- | --- |
| 1 | Save only the first batch | green | red |
| 2 | Drop `natureza=?7` from the update | green | red |
| 3 | Loop over the first item only | green | red |
| 4 | Remove both investment operation types | green | red |
| 5 | Flip the refund sign in the previous month | green | red |
| extra | Drop the last, partial batch | green | red |
| extra | Remove only one of the two operation types (2 faults) | green | red |
| extra | Ignore refunds in the previous month | green | red |
| extra | Drop any other column from the update (16 faults) | 14 green, 2 red | red |

The builder ran all 25 faults and chose the 20 extra ones. Faults 1 to 5 come from the retrospective.

## Plan Change Log

## Review Triage Log

## Verification

**Commands:**
- `npm test` -- expected: no failure
- `npm run test:coverage` -- expected: every file in scope at or above the 70% floor
- `git diff --stat d46fd4f -- src` -- expected: empty

**Manual checks:**
- Apply each fault of the table in Implementation Notes to a scratch copy; at least one test must turn red.
