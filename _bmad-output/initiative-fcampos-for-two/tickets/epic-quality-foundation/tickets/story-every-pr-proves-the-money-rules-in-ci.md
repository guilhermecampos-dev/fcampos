---
id: 1
type: story
title: "Every PR proves the money rules in CI"
parent: epic-quality-foundation
covers: [E01-REQ-01, E01-REQ-02, E01-REQ-14, E01-REQ-03, E01-REQ-04, E01-REQ-05, E01-REQ-06, E01-REQ-15, E01-REQ-07, E01-REQ-12, E01-REQ-13]
okrs: [OKR-6, OKR-8]
invariants: [INV-1, INV-3, INV-4, INV-17]
context: [src/classificar.js, src/assinaturas.js, test/classificar.test.js, package.json]
after: []
refined: true
hitl: true
risk: medium
---

# Every PR proves the money rules in CI

## Description

GitHub Actions runs the test suite with coverage on every pull request to `develop` or `main` and fails on a red test, low coverage, a slow run, a private file or a leaked secret. The money-rule invariants each have tests, and the INV-17 gap is pinned by a test that E04 must flip. Person steps: the owner approves the test stack before CI work starts (OQ-4) and approves the branch-protection setting.

## Requirements

- **E01-REQ-01 — Suite on every PR:** WHEN a pull request to `develop` or `main` opens or receives a new commit, the CI workflow shall run the test suite with coverage.
- **E01-REQ-02 — Red check:** IF any test fails, THEN the CI workflow shall report a failed check on the pull request.
- **E01-REQ-14 — Red blocks merge:** The branch protection of `develop` and `main` shall require the CI check to pass before a merge.
- **E01-REQ-03 (OKR-6) — Coverage reported:** WHEN the suite finishes in CI, the CI workflow shall publish the line coverage of the business-rule files on the pull request.
- **E01-REQ-04 (OKR-6) — Coverage floor:** IF line coverage of any file in the coverage scope is below 70%, or a file in the scope is missing from the coverage report, THEN the CI workflow shall report a failed check.
- **E01-REQ-05a — Synthetic fixtures:** The test suite shall read only synthetic fixtures stored in the repository.
- **E01-REQ-05b — No private reads:** IF a test uses a path equal to `.env` or `.dev.vars`, or starting with `data/` or `.wrangler/`, THEN CI shall fail the check.
- **E01-REQ-06 — No private files:** IF any commit of a pull request adds, modifies, or renames to or from a `.env`, `.env.*`, `.dev.vars` or `.dev.vars.*` file at any depth (except `*.example`), or a path under `data/` or `.wrangler/`, THEN CI shall fail the check.
- **E01-REQ-15 — No secrets:** IF the secret scanner, run in the same mode as its test, finds a credential in the pull request, THEN CI shall fail the check.
- **E01-REQ-07a — Integer cents (INV-1):** The test suite shall verify that classification converts Pluggy decimal amounts to integer cents without rounding error.
- **E01-REQ-07b — Bill payments (INV-3):** The test suite shall verify that a bill payment (fatura) counts as neither spending nor income on a checking account and on a card.
- **E01-REQ-07c — Own transfers (INV-3):** The test suite shall verify that a transfer between two connected accounts counts as neither spending nor income.
- **E01-REQ-07d — Refunds (INV-4):** The test suite shall verify that a refund (estorno) reduces spending.
- **E01-REQ-07e — Yields (INV-4):** The test suite shall verify that yields (rendimentos) stay out of income.
- **E01-REQ-07f — Incoming Pix is income by default (INV-17):** The test suite shall verify that an incoming Pix into C6 with no special category counts as income. Classification does not read the sender yet; E04 adds the sender rule.
- **E01-REQ-07g — INV-17 gap pinned:** The test suite shall assert today's result for a same-person deposit into C6 in a test named "known gap INV-17, fixed by E04".
- **E01-REQ-12 (OKR-6) — Suite under 5 minutes:** IF the CI test job runs longer than 5 minutes, THEN the CI workflow shall stop it and report a failed check.
- **E01-REQ-13 (OKR-8) — Strategy and traceability:** The repository shall hold a test strategy that maps each requirement ID above and INV-1, INV-3, INV-4 and INV-17 to tests.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Integer cents), `INV-3` (Not spending), `INV-4` (Refunds and yields), `INV-17` (Partner deposits are income)
- Coverage scope for this story: `src/classificar.js` and `src/assinaturas.js`. Story 2 adds `src/sync.js`, `src/pluggy.js` and `src/index.js` (see the epic Notes).
- Must not change: classification results for the existing tests in `test/classificar.test.js`.
- Must not change: developers still run the suite with `npm test`; CI runs coverage through a separate `npm run test:coverage` on a pinned Node version.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-01, -02 | Throwaway PR with one deliberately failing test | Check is red | Open a test PR, then close it and delete the branch |
| E01-REQ-14 | Branch settings of `develop` and `main` | CI check listed as required | GitHub branch settings |
| E01-REQ-03 | PR with all tests passing | Check is green and shows the coverage percentage | PR check summary |
| E01-REQ-04 | Coverage threshold set above the current value | Check is red | Temporary change in a test PR |
| E01-REQ-05b | Synthetic test sources: one opens `data/x.json`; others mention `.env.example` and `test/fixtures/data/y.json` | Guard flags only the first | Automated test of the guard script |
| E01-REQ-06 | Synthetic PR diff: `.env` added, `data/x.json` modified, `notes.json` renamed to `data/z.json`, `data/w.json` renamed to `notes2.json`, `data/old.json` deleted, `.env.example` and `test/fixtures/data/y.json` added | Guard flags only `.env`, `data/x.json`, `data/z.json` and `notes2.json`; the deletion passes; nothing is committed | Automated test of the guard script |
| E01-REQ-15 | Temporary file holding the scanner's documented sample key, created at test time and never committed | The exact command CI runs reports a finding | Automated test |
| E01-REQ-07a to -07f | Synthetic transactions for each money rule | Each rule's test passes | Automated tests |
| E01-REQ-07g | Same-person deposit from an account outside FCampos into C6 | Test passes while asserting today's value (`transferencia_interna`); its name says "known gap INV-17, fixed by E04" | Automated test |
| E01-REQ-12 | CI run timing | Test job finishes under 5 minutes | CI run log |
| E01-REQ-13 | Test strategy document | Each ID and invariant names its test; INV-17 names the known-gap test | Review in the PR |

Verify: Open a throwaway PR with a deliberately failing money-rule test: the check is red and the merge button is blocked; revert it: the check is green and shows coverage of at least 70% for the files in scope.

## References

- parent — _bmad-output/initiative-fcampos-for-two/tickets/epic-quality-foundation/epic-quality-foundation.md, sections Invariants, Requirements, Notes
- prd — _bmad-output/initiative-fcampos-for-two/prd-fcampos-for-two/prd-fcampos-for-two.md, sections Invariants, Deferred decisions and risks (OQ-4)

## Notes

- Open question: OQ-4 test stack (runner, coverage tool such as c8 or Node's built-in coverage, secret scanner, local database for story 2) — the builder proposes; the owner approves before CI work starts. Node's built-in coverage thresholds need Node 22.8 or later, while `engines` allows 20.12. The decision also names the scanner mode (for example a directory scan of the checked-out tree), and CI and the E01-REQ-15 test run that exact command.
- Decision: 2026-12-08 — today's classification breaks INV-17 for a same-person deposit; this story pins today's value in a known-gap test, so E04's fix turns it red and forces the update (see the epic Notes).
- Decision: 2026-12-08 — the owner applies the branch-protection setting (E01-REQ-14) or approves the builder applying it.
- Decision: 2026-12-22 — E01-REQ-04, E01-REQ-06 and E01-REQ-07f reworded after the build to state what was built (epic retrospective, F10 and action A7). The first two were built stricter than written; 07f was built weaker, because the sender is not read. This also corrects the 2026-12-08 known-gap decision above: the main INV-17 test may stay green after E04's fix, so E04 updates it instead of waiting for it to turn red (F1).
- Assumption: E01-REQ-07f passes on today's code; if it fails, the builder pins it as a second known gap for E04 instead of changing behavior.
- Decision: 2026-12-08 — the private-path guard matches whole paths, not substrings: `.env.example` and paths such as `test/fixtures/data/` stay allowed, and the guard's own fixture file is exempt by name.
- Decision: 2026-12-10 — the guard ignores deletions, so a pull request that removes private data committed by mistake can still merge. Deleting does not erase the data from Git history: the owner must also rewrite history and rotate any leaked credential.
