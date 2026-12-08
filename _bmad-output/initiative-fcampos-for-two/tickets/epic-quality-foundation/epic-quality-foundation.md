---
type: epic
title: "Quality foundation"
parent: initiative-fcampos-for-two
covers: [E01, CAP-8, CAP-2]
okrs: [OKR-6, OKR-8]
invariants: [INV-1, INV-2, INV-3, INV-4, INV-7, INV-8, INV-11, INV-14, INV-17]
sources: [_bmad-output/initiative-fcampos-for-two/initiative-fcampos-for-two.md, _bmad-output/initiative-fcampos-for-two/prd-fcampos-for-two/prd-fcampos-for-two.md]
companions: []
after: []
refined: true
risk: medium
---

# Quality foundation

## Description

Every pull request runs unit and API tests with coverage in CI against the code as it is today (`src/`, 10 tests at start). This is the safety net for every later epic and the core of the owner's QA portfolio. Source: PRD [Epic map, E01](../../prd-fcampos-for-two/prd-fcampos-for-two.md#epic-map).

## Outcome

The owner and any reviewer see, on every pull request, which money rules and invariants are proven and how much business-rule code is covered (OKR-6 Passable: 70%).

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-6 | Line coverage of business-rule code in `src/` | not measured (10 tests) | 70% | 85% | 95% plus a mutation-testing score | CI coverage report on every PR | S1, S2 |
| OKR-8 | Findings from two independent QA reviews at release | none held | No blocker in either | No blocker or major in either | Both recommend it as a portfolio reference | One session of each before release | S1, S2 |

## Invariants

Inherited from the parent; E01 proves the ones the current code already implements.

- **INV-1 — Integer cents:** FCampos shall store and compute every amount as integer cents.
- **INV-2 — One rule set:** Every screen, alert, report and export shall classify transactions with the same classification rules.
- **INV-3 — Not spending:** FCampos shall exclude bill payments (fatura) and transfers between two connected accounts from spending and from income.
- **INV-4 — Refunds and yields:** FCampos shall subtract refunds (estorno) from spending and keep yields (rendimentos) out of income.
- **INV-7 — Read only:** FCampos shall never move money, pay a bill or write anything at a bank or at Pluggy.
- **INV-8 — Owner's word wins:** IF a partner changed a transaction's category, owner or note, THEN the sync shall keep that change.
- **INV-11 — No session, no data:** IF a request has no valid session, THEN FCampos shall return no financial data.
- **INV-14 — Never fake zeros:** IF a bank or Pluggy is unavailable, THEN FCampos shall keep showing the last synced data instead of zeros or an empty screen.
- **INV-17 — Partner deposits are income:** FCampos shall count money that enters the C6 account from an account outside FCampos (Inter, BRB) as household income.

## Requirements

- **E01-REQ-01 — Suite on every PR:** WHEN a pull request opens or updates, CI shall run the full test suite.
- **E01-REQ-02 — Red blocks:** IF any test fails, THEN CI shall mark the pull request check as failed.
- **E01-REQ-03 (OKR-6) — Coverage reported:** WHEN the suite runs in CI, CI shall publish line coverage of business-rule code in `src/`.
- **E01-REQ-04 (OKR-6) — Coverage floor:** IF business-rule line coverage falls below 70%, THEN CI shall fail the check.
- **E01-REQ-05 — Synthetic data only:** The test suite shall use synthetic fixtures only.
- **E01-REQ-06 — No secrets or real data:** IF a pull request adds a secret, `.env`, `.dev.vars`, `data/` or `.wrangler/` file, THEN CI shall fail the check.
- **E01-REQ-07 — Money rules proven:** The test suite shall verify INV-1, INV-3 and INV-4 against the classification rules and record INV-17 as a known gap.
- **E01-REQ-08 — Read-only client:** The test suite shall verify that the Pluggy client sends only `POST /auth` and GET requests (INV-7).
- **E01-REQ-09 — Edits survive sync:** The test suite shall verify that a sync keeps partner-edited fields (INV-8).
- **E01-REQ-10 — Failed sync keeps data:** The test suite shall verify that a failed Pluggy call leaves stored transactions unchanged (INV-14).
- **E01-REQ-11 — No access, no data:** The test suite shall verify that the API returns no financial data to a request without valid access (INV-11).
- **E01-REQ-12 (OKR-6) — Suite under 5 minutes:** The full test suite shall finish in CI in under 5 minutes.
- **E01-REQ-13 (OKR-8) — Strategy and traceability:** The repository shall hold a test strategy that maps each invariant to the tests that prove it.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | Every PR proves the money rules in CI | E01-REQ-01, -02, -03, -04, -05, -06, -07, -12, -13 | INV-1, INV-2, INV-3, INV-4, INV-17 | OKR-6, OKR-8 |
| **S2** | Sync, Pluggy client and API keep their promises | E01-REQ-08, -09, -10, -11, -13 | INV-7, INV-8, INV-11, INV-14 | OKR-6, OKR-8 |

## Done when

- A pull request with a failing test shows a red check; a green one shows coverage (E01-REQ-01 to -03).
- Business-rule coverage is at least 70% and CI enforces it (OKR-6 Passable).
- INV-1, INV-3, INV-4, INV-7, INV-8, INV-11 and INV-14 each map to a passing test in the test strategy; INV-17 maps to a known-failing test that E04 turns green.
- The full suite runs in CI in under 5 minutes.

## Boundaries

- Non-goal: renaming code to English (E02); end-to-end browser tests (E08); new product behavior.
- Non-goal: invariants whose behavior does not exist yet (INV-5, INV-6, INV-9, INV-10, INV-12, INV-13, INV-15, INV-16) — each lands with the epic that builds it.
- Touch point: GitHub Actions — CI runner; owner: this epic.

## References

- parent — _bmad-output/initiative-fcampos-for-two/initiative-fcampos-for-two.md, sections OKRs, Invariants
- prd — _bmad-output/initiative-fcampos-for-two/prd-fcampos-for-two/prd-fcampos-for-two.md, sections Epic map (E01), Deferred decisions and risks (OQ-4)

## Notes

- Open question: OQ-4 test stack (runner, coverage, API test harness, mutation tool) — PRD assigns it to Winston at the start of E01; proposed as a hitl decision inside S1.
- Assumption: INV-11 is proven against today's access rule (localhost only, or `API_TOKEN` when set) until E03 adds sign-in.
- Source conflict: INV-17 (and the "connected accounts" scope of INV-3) vs `natureza()` in `src/classificar.js` — today any transfer Pluggy tags as same-person (category `04000000`) is an internal transfer, so a deposit from the owner's own Inter or BRB account into C6 would count as neither income nor spending. Settled by the Decision below.
- Decision: 2026-12-08 — E01 adds no behavior: story 1 records INV-17 (and INV-3 for an own, unconnected source account) as a known-failing test that names the gap; E04 fixes the classification and turns that test green.
