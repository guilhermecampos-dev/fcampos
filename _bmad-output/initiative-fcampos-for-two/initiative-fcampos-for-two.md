---
type: initiative
title: "FCampos for Two"
okrs: [OKR-1, OKR-2, OKR-3, OKR-4, OKR-5, OKR-6, OKR-7, OKR-8]
sources: [_bmad-output/initiative-fcampos-for-two/prd-fcampos-for-two/prd-fcampos-for-two.md]
companions: [_bmad-output/initiative-fcampos-for-two/prd-fcampos-for-two/prd-fcampos-for-two.md]
after: []
risk: medium
---

# FCampos for Two

## Description

Release 1 of FCampos: the couple follows their money every day from an app installed on both phones, and a quality foundation proves the rules. Full context, journeys and rationale live in the [initiative PRD](prd-fcampos-for-two/prd-fcampos-for-two.md).

## Outcome

The couple runs bills, balances, alerts and the month-end review from FCampos instead of a spreadsheet, on code a senior QA would sign off on (OKR-1 to OKR-8).

## OKRs

Objective 1 — The couple runs their money from FCampos, not from spreadsheets. Objective 2 — Quality a senior QA would sign off on.

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Children |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **OKR-1 — Spreadsheet retired** | Consecutive months of bills handled only in FCampos | 0 (Excel) | 1 month | 2 months | 3 months and the spreadsheet deleted | Owner confirms at each month-end review | E05 |
| **OKR-2 — Both partners use it** | Days per week the second partner opens the app | 0 | 2 | 4 | Every day | Per-user access log, read weekly | E03, E04 |
| **OKR-3 — Bills check themselves** | Share of paid bills the app checked off with no manual fix | n/a | 70% | 90% | 98% | Monthly count of automatic vs manual checks | E05 |
| **OKR-4 — Totals match the bank** | Monthly spending difference vs bank statements (shared account + credit card) | not measured | ≤ R$ 10 | ≤ R$ 1 | Exact for 3 months in a row | Owner reconciles once a month | E04 |
| **OKR-5 — Alerts arrive** | Transactions alerted within 1 h after the sync that brought them | n/a | 95% | 99% | 100% | Alert log vs synced transactions, weekly | E06 |
| **OKR-6 — Rules covered** | Line coverage of business-rule code in `src/` | not measured (10 tests) | 70% | 85% | 95% plus a mutation-testing score | CI coverage report on every PR | E01, E02 |
| **OKR-7 — Journeys proven** | Journeys UJ-1, UJ-2, UJ-3, UJ-4 with a passing end-to-end test in CI | 0 of 4 | 3 of 4 | 4 of 4 | 4 of 4 on phone and desktop sizes | CI run on every PR | E08 |
| **OKR-8 — QA sign-off** | Findings from two independent reviews at release: a human senior QA chosen by the owner, and the BMad review agents (`bmad-code-review`, `bmad-review`) | none held | No blocker in either | No blocker or major in either | Both recommend it as a portfolio reference | One session of each before release | E01, E08 |

Counter-metrics: alert opt-outs per month (OKR-5); full test-suite run time under 5 minutes (OKR-6); bills checked off but not paid = 0 (OKR-3).

## Capabilities

| ID | Capability | Owning Epics | OKRs Moved |
|---|---|---|---|
| **CAP-1** | **Bank sync and connection health** — pull shared account, credit card and savings account data; warn on stale data and expiring access | E04, E06 | OKR-4, OKR-5 |
| **CAP-2** | **Classification** — one rule set for spending, income, bills, refunds, yields; "to review" when unsure | E01, E02, E04 | OKR-4, OKR-6 |
| **CAP-3** | **Accounts and balances** — per-account views, spend-left, discreet mode, non-member account hidden | E04 | OKR-2, OKR-4 |
| **CAP-4** | **Household access** — installable home-screen app and responsive web for signed-in members only | E03 | OKR-2 |
| **CAP-5** | **Bills checklist** — fixed and card bills, checked off automatically | E05 | OKR-1, OKR-3 |
| **CAP-6** | **Alerts** — every transaction and every problem, by email, to both partners | E06 | OKR-5 |
| **CAP-7** | **Month-end review** — spending by category, category limits, PDF, day-1 summary email | E07 | OKR-1, OKR-4 |
| **CAP-8** | **Automated quality** — unit and API tests, coverage, CI on every PR | E01, E02 | OKR-6, OKR-8 |
| **CAP-9** | **Journey proof and QA reports** — end-to-end tests of UJ-1 to UJ-4, published quality reports | E08 | OKR-7, OKR-8 |

## Invariants

Every epic inherits these. Each one becomes at least one automated test.

**Money and calculations**
- **INV-1 — Integer cents:** FCampos shall store and compute every amount as integer cents.
- **INV-2 — One rule set:** Every screen, alert, report and export shall classify transactions with the same classification rules.
- **INV-3 — Not spending:** FCampos shall exclude bill payments (fatura) and transfers between two connected accounts from spending and from income.
- **INV-17 — Partner deposits are income:** FCampos shall count money that either partner moves into the shared account from an account outside FCampos as income, whatever the sending CPF.
- **INV-4 — Refunds and yields:** FCampos shall subtract refunds (estorno) from spending and keep yields (rendimentos) out of income.
- **INV-5 — Report adds up:** The month-end report total shall equal the sum of the transactions the report lists.
- **INV-6 — Non-member money stays out:** FCampos shall not show an account hidden because its money belongs to someone outside the household, or any of its transactions, on any screen, total, alert, report or export.
- **INV-7 — Read only:** FCampos shall never move money, pay a bill or write anything at a bank or at Pluggy.

**Categories**
- **INV-8 — Partner's edit wins:** IF a partner changed a transaction's category, assigned person or note, THEN the sync shall keep that change.
- **INV-9 — No silent guess:** IF FCampos cannot classify a transaction with confidence, THEN FCampos shall mark the transaction "to review" instead of choosing a category silently.

**Access**
- **INV-10 — Household only:** FCampos shall serve financial data only to signed-in members of the household.
- **INV-11 — No session, no data:** IF a request has no valid session, THEN FCampos shall return no financial data.

**When something fails**
- **INV-12 — Show the age of the data:** FCampos shall show the time of the last successful sync on every screen that shows amounts.
- **INV-13 — Stale warning:** IF the last successful sync is older than 36 hours, THEN FCampos shall show a stale-data warning and email the owner.
- **INV-14 — Never fake zeros:** IF a bank or Pluggy is unavailable, THEN FCampos shall keep showing the last synced data instead of zeros or an empty screen.
- **INV-15 — No lost alert:** IF an alert email fails, THEN FCampos shall retry it and include the transaction in the next alert.
- **INV-16 — Expiry warning:** IF the Pluggy client secret or a bank consent expires within 15 days, THEN FCampos shall warn the owner in the app and by email.

## Done when

- OKR-1 to OKR-8 each reach at least the Passable band.
- Journeys UJ-1 to UJ-4 pass end-to-end in CI on phone and desktop sizes (OKR-7).
- Both QA reviews report no blocker (OKR-8).
- Every INV-1 to INV-17 has at least one automated test that passes in CI.

## Boundaries

- Non-goal: Release 2 scope — AI suggestions, couple settlement, unusual-spending detection, savings goals, WhatsApp alerts, IRPF helper, learned categorization rules.
- Non-goal: moving money or paying bills; App Store or Play Store release; features for other households.
- Touch point: Meu Pluggy / Pluggy API — read-only data source; owner: E04.
- Touch point: email service — alerts and reports; owner: E06.

## References

- prd — _bmad-output/initiative-fcampos-for-two/prd-fcampos-for-two/prd-fcampos-for-two.md, sections OKRs, Capabilities Matrix, Invariants, Epic map, Deferred decisions and risks

## Notes

- Open question: OQ-1 to OQ-10 stay as listed in the PRD's Deferred decisions and risks, each with its owner.
- Decision: 2026-12-08 — epic split adopted verbatim from the PRD Epic map (E01–E08), approved by the owner on 2026-12-07.
- Decision: 2026-12-08 — INV-8 and INV-17 wording clarified after the PR #2 review, in step with PRD 1.5.1.
- Decision: 2026-12-22 — every story that adds or changes tests of an invariant carries the deliberate-break rule in its `Verify` line: someone other than the builder chooses the breaks, and the plan records which were caught and missed. Text to copy: [test strategy, Deliberate breaks](../../docs/test-strategy.md#deliberate-breaks). Source: E01 retrospective, action A2.
