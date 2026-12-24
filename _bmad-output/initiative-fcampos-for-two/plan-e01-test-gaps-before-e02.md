---
title: 'E01 action A4: close the five test gaps before E02'
type: chore
ticket: ''
created: '2026-12-22'
status: built
baseline_revision: 'd46fd4f511292f84affcea247610fd899e99c7d8'
route: oneshot
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context: [docs/test-strategy.md]
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Five deliberate faults in `src/` leave the test suite green ([E01 retrospective, Test gaps before E02](tickets/epic-quality-foundation/epic-quality-foundation-retrospective.md#test-gaps-before-e02), finding F4). E02 renames all of `src/` and relies on this suite as its safety net.

**Approach:** Add one test for each fault, with synthetic data and no change to `src/`. Success signal: each fault, applied on its own to a scratch copy, turns at least one test red; `npm test` and `npm run test:coverage` pass with `src/` unchanged; the test strategy lists the new tests.

</frozen-after-approval>

## Implementation Notes

- **Route and risk:** the short route, because the estimate was under 100 added lines of tests. The first version added 102; the two reviews brought more. Risk is low: nothing in the app's behavior changes. The owner approved action A4 and its start on 2026-12-22.
- **Tests added:** five in `test/sync.test.js` (two of them after the PR #12 review), one in `test/regras-dinheiro.test.js`, one in `test/api.test.js`. The helper `sincronizarCom` gained an optional list of item IDs.
- **Fault 2 is covered for every column, not only `natureza`:** the test compares the re-synced row with a first sync of the same data. A guard asserts that every updated column changed, `conta_id` and `atualizado_em` included, so a new column cannot be left out unnoticed.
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
| extra | Drop any other column from the update (18 faults) | 16 green, 2 red | red |
| review | Drop any column from the `contas` update (10 faults) | 7 green, 3 red | red |
| review | Drop any column from the `itens` update (7 faults) | green | red |
| review | Stop at an item with an expired authorization (`break` instead of `continue`) | green | red |

The builder ran all 45 faults; 40 of them left the earlier suite green. Faults 1 to 5 come from the retrospective, the first reviewer pointed out `conta_id` and `atualizado_em`, the PR #12 review added the last 18, and the builder chose the other 20.

## Plan Change Log

## Review Triage Log

Pass 1, 2026-12-22: one independent reviewer (an agent that did not write the tests), by inspection only. Verdicts: 1 medium, 2 low, 0 false.

| Finding | Verdict | Route | Evidence and action |
| --- | --- | --- | --- |
| The re-sync test does not cover `conta_id`, while the docs say every Pluggy column is covered; `atualizado_em` is also undetected | medium | patch | Confirmed: dropping either column from the update left the suite green. The re-read transaction now moves to another account on a later date; both faults turn the test red |
| The re-sync test never calls `somenteLeitura()`, so rows E01-REQ-08a and E01-REQ-08b of the strategy are false | low | patch | Confirmed: the fakes were discarded. Each of its syncs now checks its requests |
| The plan gives "under 100 lines" as the size, and the tests added 102 | low | patch | Confirmed with `git diff --numstat`. The note now separates the estimate from the result |

Pass 2, 2026-12-24: review of PR #12 on `20be9a4`, submitted from the owner's account. Verdicts: 2 medium, 1 low, 0 false.

| Finding | Verdict | Route | Evidence and action |
| --- | --- | --- | --- |
| Leaving a column out of the `contas` or `itens` update keeps the suite green for 14 of 17 columns | medium | patch | Reproduced all 14. A second re-sync test covers both tables with the same guard; all 17 faults turn a test red |
| `break` instead of `continue` on an expired item keeps the suite green | medium | patch | Reproduced. A new test puts an expired item before a healthy one and checks that the second is stored |
| "Every column that comes from Pluggy" is only true for transactions | low | patch | Confirmed. The first fix makes it true for the three tables; the strategy, the test title and the PR description now name them |

## Verification

**Commands:**
- `npm test` -- expected: no failure
- `npm run test:coverage` -- expected: every file in scope at or above the 70% floor
- `git diff --stat d46fd4f -- src` -- expected: empty

**Manual checks:**
- Apply each fault of the table in Implementation Notes to a scratch copy; at least one test must turn red.
