---
id: 1
type: story
title: "Every PR proves the money rules in CI"
parent: epic-quality-foundation
covers: [E01-REQ-01, E01-REQ-02, E01-REQ-03, E01-REQ-04, E01-REQ-05, E01-REQ-06, E01-REQ-07, E01-REQ-12, E01-REQ-13]
okrs: [OKR-6, OKR-8]
invariants: [INV-1, INV-2, INV-3, INV-4, INV-17]
context: [src/classificar.js, src/assinaturas.js, test/classificar.test.js, package.json]
after: []
refined: false
hitl: true
risk: medium
---

# Every PR proves the money rules in CI

## Description

GitHub Actions runs the test suite with coverage on every pull request and fails on a red test, low coverage, a slow run or a leaked secret. The money-rule invariants each have tests. Person step: before any CI work, the builder proposes the test stack and the owner approves it (OQ-4).

## Requirements

- **E01-REQ-01 — Suite on every PR:** WHEN a pull request to `main` opens or receives a new commit, the CI workflow shall run `npm test`.
- **E01-REQ-02 — Red blocks:** IF any test fails, THEN the CI workflow shall report a failed check on the pull request.
- **E01-REQ-03 (OKR-6) — Coverage reported:** WHEN the suite finishes in CI, the CI workflow shall publish the line coverage of business-rule code in `src/` on the pull request.
- **E01-REQ-04 (OKR-6) — Coverage floor:** IF business-rule line coverage is below 70%, THEN the CI workflow shall report a failed check.
- **E01-REQ-05 — Synthetic data only:** The test suite shall read only synthetic fixtures stored in the repository.
- **E01-REQ-06 — No private files:** IF a pull request adds `.env`, `.dev.vars`, or a file under `data/` or `.wrangler/`, THEN the CI workflow shall report a failed check.
- **E01-REQ-06 — No secrets:** IF the secret scanner finds a credential in a pull request's changes, THEN the CI workflow shall report a failed check.
- **E01-REQ-07 — Integer cents (INV-1):** The test suite shall verify that classification converts Pluggy decimal amounts to integer cents without rounding error.
- **E01-REQ-07 — Bill payments (INV-3):** The test suite shall verify that a bill payment (fatura) counts as neither spending nor income on a checking account and on a card.
- **E01-REQ-07 — Own transfers (INV-3):** The test suite shall verify that a transfer between two connected accounts counts as neither spending nor income.
- **E01-REQ-07 — Refunds (INV-4):** The test suite shall verify that a refund (estorno) reduces spending.
- **E01-REQ-07 — Yields (INV-4):** The test suite shall verify that yields (rendimentos) stay out of income.
- **E01-REQ-07 — Partner deposits (INV-17):** The test suite shall verify that a deposit into C6 from Inter or BRB counts as income.
- **E01-REQ-12 (OKR-6) — Suite under 5 minutes:** IF the CI test job runs longer than 5 minutes, THEN the CI workflow shall stop it and report a failed check.
- **E01-REQ-13 (OKR-8) — Strategy and traceability:** The repository shall hold a test strategy that maps INV-1, INV-3, INV-4 and INV-17 to the tests that prove them.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Integer cents), `INV-2` (One rule set), `INV-3` (Not spending), `INV-4` (Refunds and yields), `INV-17` (Partner deposits are income)
- Must not change: classification results for the existing tests in `test/classificar.test.js`.
- Must not change: the `npm test` command developers run locally.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-01, -02 | PR with one deliberately failing test | Check is red | Open a test PR |
| E01-REQ-03 | PR with all tests passing | Check is green and shows the coverage percentage | Open a test PR |
| E01-REQ-04 | Coverage threshold set above the current value | Check is red | Temporary change in a test PR |
| E01-REQ-06 | PR that adds an empty `.env` or a fake key | Check is red | Open a test PR, then close it |
| E01-REQ-07 | Synthetic transactions for each money rule | Each rule's test passes | Automated tests |
| E01-REQ-12 | CI run timing | Test job finishes under 5 minutes | CI run log |
| E01-REQ-13 | Test strategy document | Rows for INV-1, INV-3, INV-4, INV-17 name passing tests | Review in the PR |

Verify: Open a PR with a deliberately failing money-rule test: the check is red; revert it: the check is green and shows business-rule coverage of at least 70%.

## References

- parent — _bmad-output/initiative-fcampos-for-two/tickets/epic-quality-foundation/epic-quality-foundation.md, sections Invariants, Requirements, Notes
- prd — _bmad-output/initiative-fcampos-for-two/prd-fcampos-for-two/prd-fcampos-for-two.md, sections Invariants, Deferred decisions and risks (OQ-4)

## Notes

- Open question: OQ-4 test stack (runner, coverage tool, secret scanner, local database for story 2) — the builder proposes; the owner approves before CI work starts.
- Unknown: whether today's classification meets INV-17 — see the `Source conflict:` line in the epic Notes; this story stays `refined: false` until a `Decision:` settles it.
