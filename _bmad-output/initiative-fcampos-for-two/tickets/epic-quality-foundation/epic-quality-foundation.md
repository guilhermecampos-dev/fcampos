---
type: epic
title: "Quality foundation"
parent: initiative-fcampos-for-two
covers: [E01, CAP-8, CAP-2]
okrs: [OKR-6, OKR-8]
invariants: [INV-1, INV-3, INV-4, INV-7, INV-8, INV-11, INV-14, INV-17]
sources: [_bmad-output/initiative-fcampos-for-two/initiative-fcampos-for-two.md, _bmad-output/initiative-fcampos-for-two/prd-fcampos-for-two/prd-fcampos-for-two.md]
companions: []
after: []
status: done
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

Inherited from the parent. E01 tests the ones that apply to today's code; INV-17, and the INV-8 and INV-14 edge cases found in review, are pinned as known gaps that E04 fixes (see Notes).

- **INV-1 — Integer cents:** FCampos shall store and compute every amount as integer cents.
- **INV-3 — Not spending:** FCampos shall exclude bill payments (fatura) and transfers between two connected accounts from spending and from income.
- **INV-4 — Refunds and yields:** FCampos shall subtract refunds (estorno) from spending and keep yields (rendimentos) out of income.
- **INV-7 — Read only:** FCampos shall never move money, pay a bill or write anything at a bank or at Pluggy.
- **INV-8 — Partner's edit wins:** IF a partner changed a transaction's category, assigned person or note, THEN the sync shall keep that change.
- **INV-11 — No session, no data:** IF a request has no valid session, THEN FCampos shall return no financial data.
- **INV-14 — Never fake zeros:** IF a bank or Pluggy is unavailable, THEN FCampos shall keep showing the last synced data instead of zeros or an empty screen.
- **INV-17 — Partner deposits are income:** FCampos shall count money that either partner moves into the shared account from an account outside FCampos as income, whatever the sending CPF.

## Requirements

- **E01-REQ-01 — Suite on every PR:** WHEN a pull request opens or updates, CI shall run the full test suite.
- **E01-REQ-02 — Red check:** IF any test fails, THEN CI shall mark the pull request check as failed.
- **E01-REQ-03 (OKR-6) — Coverage reported:** WHEN the suite runs in CI, CI shall publish line coverage of business-rule code in `src/`.
- **E01-REQ-04 (OKR-6) — Coverage floor:** IF line coverage of any business-rule file falls below 70%, or a business-rule file is missing from the coverage report, THEN CI shall fail the check.
- **E01-REQ-05 — Synthetic data only:** The test suite shall use synthetic fixtures only.
- **E01-REQ-06 — No private files:** IF any commit of a pull request adds, modifies, or renames to or from a `.env`, `.env.*`, `.dev.vars` or `.dev.vars.*` file at any depth (except `*.example`), or a path under `data/` or `.wrangler/`, THEN CI shall fail the check.
- **E01-REQ-07 — Money rules proven:** The test suite shall verify INV-1, INV-3 and INV-4 against the classification rules and record INV-17 as a known gap.
- **E01-REQ-08 — Read-only client:** The test suite shall verify that the Pluggy client sends only `POST /auth` and GET requests (INV-7).
- **E01-REQ-09 — Edits survive sync:** The test suite shall verify that a sync keeps partner-edited fields (INV-8).
- **E01-REQ-10 — Failed sync keeps data:** The test suite shall verify that a failed Pluggy call leaves stored transactions unchanged (INV-14).
- **E01-REQ-11 — No access, no data:** The test suite shall verify that the API returns no financial data to a request without valid access (INV-11).
- **E01-REQ-12 (OKR-6) — Suite under 5 minutes:** The full test suite shall finish in CI in under 5 minutes.
- **E01-REQ-13 (OKR-8) — Strategy and traceability:** The repository shall hold a test strategy that maps each invariant to the tests that prove it.
- **E01-REQ-14 — Red blocks merge:** The branch protection of `develop` and `main` shall require the CI check to pass before a merge.
- **E01-REQ-15 — No secrets:** IF the secret scanner finds a credential in a pull request, THEN CI shall fail the check.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | Every PR proves the money rules in CI | E01-REQ-01 to -07, -12 to -15 | INV-1, INV-3, INV-4, INV-17 | OKR-6, OKR-8 |
| **S2** | Sync, Pluggy client and API keep their promises | E01-REQ-08, -09, -10, -11, -13 | INV-7, INV-8, INV-11, INV-14 | OKR-6, OKR-8 |

## Done when

- A pull request with a failing test shows a red check and cannot merge; a green one shows coverage (E01-REQ-01 to -03, -14).
- Coverage of the business-rule files is at least 70% and CI enforces it (OKR-6 Passable).
- INV-1, INV-3, INV-4, INV-7, INV-8, INV-11 and INV-14 each map to a passing test in the test strategy; INV-17 maps to a known-gap test that E04 flips.
- The full suite runs in CI in under 5 minutes.
- `develop` and `main` require the CI check to pass before merge.
- Each known-gap test (INV-8, INV-14, INV-17) names E04 in its title and in the test strategy.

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
- Source conflict: INV-17 (and the "connected accounts" scope of INV-3) vs `natureza()` in `src/classificar.js` — today any transfer Pluggy tags as same-person (category `04000000`) is an internal transfer, so a deposit from the owner's own account at another bank into the shared account would count as neither income nor spending. A second cause: the `/pagamento recebido/` match in `natureza()` applies to every account type, so a Pix into the shared account described "Pagamento recebido" becomes a bill payment. Settled by the next Decision.
- Decision: 2026-12-22 — E01-REQ-04, E01-REQ-06 and story 1's E01-REQ-07f now state what was built (retrospective F10, action A7). The main INV-17 known-gap test may stay green after E04's fix, so E04 updates it instead of waiting for it to turn red (F1); this corrects the next Decision.
- Decision: 2026-12-08 — E01 adds no behavior. A known-gap test asserts today's wrong result and names E04 in its title, so CI stays green and E04's fix turns it red, forcing the update. Story 1 pins INV-17; story 2 pins the INV-8 and INV-14 gaps.
- Decision: 2026-12-08 — "business-rule files" means `src/classificar.js`, `src/assinaturas.js`, `src/sync.js`, `src/pluggy.js` and `src/index.js`. Story 1's coverage scope is the first two; story 2 adds the other three, and the 70% floor then applies to all five.
- Decision: 2026-12-08 — INV-2 (One rule set) is not tested in E01: today only `classificar()` classifies, and there is one consumer. E08 proves INV-2 across screens, alerts, reports and exports.
- Source conflict: INV-8 and INV-14 vs the pending clean-up in `src/sync.js` — a pending transaction that posts under a new id loses its partner edits, and an empty successful response removes stored pending rows. Settled by the first Decision above.
