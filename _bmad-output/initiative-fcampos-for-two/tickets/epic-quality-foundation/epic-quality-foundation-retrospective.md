---
epic: epic-quality-foundation
date: 2026-12-22
verdict: accepted-with-open-items
criteria: declared
headless: false
---

# Retrospective: Quality foundation (E01)

> Status: final. The owner accepted the epic with open items on 2026-12-22 (see [Acceptance verdict](#acceptance-verdict)). The owner approved all action items the same day.

## Epic summary

Epic: [Quality foundation](epic-quality-foundation.md). It gave FCampos continuous integration (CI), tests of the money rules, and tests of the sync, the Pluggy client and the API. No file in `src/` changed (`git diff --stat bff5cfa 5b0a05f -- src` is empty).

| Ticket | Status | Merged | Range measured |
| --- | --- | --- | --- |
| 1.1 [Every PR proves the money rules in CI](tickets/story-every-pr-proves-the-money-rules-in-ci.md) | done | [PR #6](https://github.com/guilhermecampos-dev/fcampos/pull/6), merge `28b4b3f` | `bff5cfa..28b4b3f` (22 commits and the merge) |
| 1.2 [Sync, Pluggy client and API keep their promises](tickets/story-sync-pluggy-client-and-api-keep-their-promises.md) | done | [PR #10](https://github.com/guilhermecampos-dev/fcampos/pull/10), squash `5b0a05f` | `9f591fc..5b0a05f` (1 commit) |

- **Unfinished tickets:** none. **Tickets still at `built`:** none.
- **Range recovery:** story 1.2's recorded baseline `267c380` is not in the branch history, because the PR was squashed. Both ranges were recovered from the plan commits on the main line. `28b4b3f..9f591fc` (PR #9, the any-household design rule) lies between the stories and is not epic work.
- **Trace report:** clean. All 15 requirements are covered, OKR-6 and OKR-8 are mapped, all 8 invariants are declared, and both plans are linked with no missing IDs.
- **Owner's focus:** defects the review missed, the plan approved without the owner, and readiness for E04, with a balanced look at the rest.

**Evidence read:** the epic, both stories, both plans with their triage logs, the [test strategy](../../../../docs/test-strategy.md), the [deferred work list](../../deferred-work.md), PRs #6 and #10 with every review comment, throwaway PRs #7 and #8, CI runs, branch protection settings, and the local session logs of the build and review sessions. **Missing:** no previous retrospective, run folder or companion file exists.

## Findings

The owner accepted the epic with these findings open and approved the actions they lead to. "Break" means a deliberate fault put into a scratch copy of `src/` to see whether a test fails.

### Readiness for E04

**F1. The main INV-17 known-gap test may stay green when E04 fixes the gap.** *Defer to E04 (action A3).*
The epic and the strategy say that E04's fix turns this test red. The test calls `classificar(t, conta)` with no list of household accounts (`test/regras-dinheiro.test.js:108`). E04's recorded rule compares the sender with the stored household accounts ([E04 Notes](../epic-accounts-and-balances/epic-accounts-and-balances.md#notes)), and that data is not an input of `classificar` today (`src/classificar.js:108`). A simulated fix that passes the accounts as a new optional argument left all tests green. Simulated fixes for the other three pins (INV-17 "Pagamento recebido", INV-8, INV-14) each turned exactly their own test red.

**F2. An incomplete transaction list is treated as complete, and pending rows are deleted.** *Defer to E04 (action A3).*
The client stops without an error when `next` has no `after` cursor, when the cursor repeats, or after 200 pages (`src/pluggy.js:82-91`). The sync then deletes every stored pending row that is missing from the partial list (`src/sync.js:89`). Reproduced: with a `next` link that had no `after`, the sync returned `ok: true` and removed one pending row that was on page 2. This is a third path to the INV-14 problem. It is not in the strategy's known gaps, and a fix that only handles an empty answer (REQ-10d) would not cover it. A client test asserts the silent stop as correct (`test/pluggy.test.js:60`). Nothing shows whether Pluggy ever sends such a link.

**F3. A transaction without an amount is stored as zero.** *Defer to E04 (action A3).*
`paraCentavos` returns `null` for a missing amount, which the INV-1 test checks, but `classificar` turns that `null` into `0` (`src/classificar.js:110`). Reproduced: `amount: undefined` gives `valor_centavos: 0`. A follow-up check on 2026-12-22 showed that a re-sync also replaces a correct stored amount with `0`, and that an account returned without a balance replaces the stored balance with `null`. That is a fake zero, which INV-14 exists to prevent. The code predates the epic. Nothing shows whether Pluggy ever omits the amount.

### Verification gaps

**F4. High line coverage hides rules that no test checks.** *Fix now (actions A2, A4; the five breaks below are scoped in [Test gaps before E02](#test-gaps-before-e02)).*
Line coverage is 100% on four files and 95.79% on `src/pluggy.js`, yet 24 of 43 breaks chosen by hand left the suite green.

| File | Breaks | Caught | Missed |
| --- | --- | --- | --- |
| `src/sync.js` | 17 | 6 | 11 |
| `src/pluggy.js` | 5 | 2 | 3 |
| `src/classificar.js` | 10 | 6 | 4 |
| `src/index.js` | 11 | 5 | 6 |

This is not a mutation score: the breaks were picked to probe suspected weak spots, some fall outside E01's requirements, and two of the missed breaks in `src/classificar.js` are masked because another condition catches the same bill payment. The missed breaks that matter most:

- The sync saves only the first 50 transactions of an account (`src/sync.js:9-17`).
- A re-sync does not update `natureza`, the field that decides spending or income (`src/sync.js:146`).
- An investment application or redemption counts as spending or income (`src/classificar.js:88`).
- A refund has the wrong sign in the previous month's total (`src/index.js:171`).
- Only the first connected bank is synced.

The four breaks aimed directly at INV-1 and INV-8 were all caught. This run did not aim any at INV-7 or INV-11; the PR #10 breaks cover those.

**F5. The failing path of the per-file coverage floor has no end-to-end check in CI.** *Accept.*
Throwaway PR #8 proved the floor on 2026-12-14. Commit `8e584c3` replaced that mechanism on 2026-12-16 with `scripts/cobertura.mjs`, whose helper function is tested but whose `main()` is not. The strategy still cites the throwaway PR for E01-REQ-04. In this retrospective, removing three test files in a scratch copy made the script exit 1 and name both files below 70%, so the gate works today.

### Process

**F6. The quick review missed important gaps in both stories.** *Fix now (action A1).*
Each quick pass reported 12 findings. A later review then left 11 comments on PR #6 and 4 on PR #10, two of them marked "fix before merge". The cause is in the setup:

- `review = "quick"` is the shipped default (`.claude/skills/bmad-build/customize.toml:105`), and both plans record `review_source: pinned`. Medium risk and the full route did not lead to a deeper review.
- The quick lens is told to review by inspection only and not to run tests, so it cannot find a test that stays green on broken code.
- The builder did break the code by hand, but with 7 breaks of its own choice. On PR #10 the later review tried 8 others, and 6 passed unnoticed.

The shipped `thorough` set includes a verification-gap lens. It is also inspection only, so it does not replace deliberate breaks: A1 alone would not close this gap, and A2 is the action that does.

**F7. The agent approved the story 1.2 plan without the owner.** *Fix now (action A5).*
The build session chose "Approve and continue" on 2026-12-18 because the story is `hitl: false` (no person step required) and the task asked for an open PR. It said so in its report the same day, before the merge on 2026-12-22. The owner approved the story 1.1 plan in person on 2026-12-14. No written rule says which behavior is right: `AGENTS.md` does not mention plan approval. No defect was traced to the missing approval.

**F8. The PR reviews were written by a second agent session, not by a person.** *Fix now (action A6).*
The session logs show that the owner asked a separate Claude session to review PRs #6 and #10, and that session broke the code on purpose and drafted the comments. The owner published the PR #10 review; the agent posted its summary comment directly, at the owner's request. The same applies outside this epic: an agent session also drafted the review comments on PR #2 (19) and PR #3 (6), and the review of PR #11, which adds this retrospective, is agent-written and says so. The reviews of PR #12 (2026-12-24) and PR #13 (2026-12-27) are agent-written too, without a notice in their text. GitHub shows only the owner's account, so a portfolio reader would take these for human reviews. This matters for OKR-8, which asks for one review by a human senior QA and one by the BMad agents. Neither has been held.

**F9. Story 1.1's plan does not record its second review.** *Accept.*
The PR #6 review changed the coverage floor, the guard and the secret scan, but the plan's triage log stops at pass 1 and its change log is empty. Its frozen decision still names the replaced `--test-coverage-lines=70` option. Story 1.2's plan records its second pass. The PR and the strategy hold the current facts.

### Spec-to-implementation reconciliation

**F10. Three requirements no longer match what was built.** *Fix now (action A7).*

| Requirement | Text | As built |
| --- | --- | --- |
| E01-REQ-04 | Coverage of the files in scope is at least 70% | Stricter: each file must reach 70%, and a missing file fails |
| E01-REQ-06 | Blocks `.env` and `.dev.vars` | Stricter: blocks `.env`, `.env.*`, `.dev.vars` and `.dev.vars.*` at any depth, except examples |
| E01-REQ-07f | A Pix from the other partner's CPF (Brazilian taxpayer ID) counts as income | Weaker: any incoming Pix with no special category counts as income; the sender is not read |

### Other aggregate views

- **Architecture:** checked and clean. The five imports between `src/` files are the same before and after the epic.
- **File growth:** checked and clean. The largest new file is `test/api.test.js` (304 lines).
- **Duplication:** three test files build a transaction with their own small `tx` helper. *Accept.*
- **Pattern divergence:** the per-file floor tests in `test/cobertura.test.js` carry E01-REQ-03 in their titles, but the floor is E01-REQ-04. The strategy maps them correctly. *Accept.*
- **Branch protection:** `strict` is off, so a PR can merge without being updated to the latest `develop`. With one PR open at a time the exposure is small. *Accept.*

**Review scope:** the adversarial, edge-case and verification-gap lenses ran in this session, without subagents, over the two ranges. A later session on 2026-12-22 reproduced F1, F2, F3, F5 and the five breaks listed in F4, and checked the PR comments and branch protection behind F6. It did not repeat the other breaks or read the session logs behind F7 and F8.

## Behavior verification

The epic changed no runtime behavior, so the app was not run. What was exercised:

- `npm test`: 58 tests, 56 passed, 0 failed, 2 skipped because gitleaks is not installed locally. In the last CI run of PR #10 (`51058187238`), all 58 passed.
- `npm run test:coverage`: all five files above the floor, with the figures in F4.
- The breaks, the four simulated E04 fixes and the F2, F3 and F5 checks ran in a scratch copy outside the repository.

## Previous-retro follow-through

Nothing to follow through on: no previous retrospective file exists. E01 is the first epic.

## Action items

The owner approved all eight on 2026-12-22. The Status column says where each one stands. The findings above describe the state on 2026-12-22, before the actions.

| # | Action | Type | Owner | From | Status |
| --- | --- | --- | --- | --- | --- |
| A1 | Set `review = "auto"` in `_bmad/custom/bmad-build.toml`, so that plans on the full route get the thorough lenses | Process | Owner approves; agent applies | F6 | Done 2026-12-24 for `bmad-build`, and 2026-12-29 for `bmad-build-auto` after the PR #13 review: the workflow gives the full route the four thorough lenses and the short route the quick one |
| A2 | For stories that add or change tests of an invariant, require deliberate breaks chosen by someone other than the builder, and record caught and missed breaks in the plan | Process | Sofia (PO) adds it to the story `Verify` lines | F4, F6 | Done 2026-12-24 as a standing rule: [test strategy](../../../../docs/test-strategy.md#deliberate-breaks), the initiative Notes, and the E04 and E08 Notes. The stories do not exist yet, so Sofia copies it into each `Verify` line when she writes them |
| A3 | Add to E04: update the INV-17 test to pass household accounts; pin the incomplete-list, missing-amount and missing-balance cases before fixing them; correct the "turns it red" text in the strategy; complete the sender's branch and account number in the 07c and 07g test data, which today has only the bank code (`routingNumber`), and define the result when a Pix arrives without them | Spec reconciliation | Sofia (PO) | F1, F2, F3 | Done 2026-12-24: [E04](../epic-accounts-and-balances/epic-accounts-and-balances.md#notes) and the strategy. E04 changes the tests. The result for a Pix without sender data is an open question there, for the owner |
| A4 | Close the five missed breaks listed in F4, before E02 starts | Remediation, [Test gaps before E02](#test-gaps-before-e02) | Amelia (developer) | F4 | Done 2026-12-24: [PR #12](https://github.com/guilhermecampos-dev/fcampos/pull/12), merge `f24796a` |
| A5 | Write the owner's rule in `AGENTS.md`: an agent may approve its own plan only when the plan's risk is low; medium-risk and high-risk plans wait for the owner | Process | Agent applies | F7 | Done 2026-12-24: `AGENTS.md`, Policy. Extended 2026-12-29: `bmad-build-auto`, which never waits for approval, is for low-risk tickets only |
| A6 | Document that agents wrote the reviews of PRs #2, #3, #6, #10, #11, #12 and #13, and choose the human senior QA for OKR-8 before release | Process | Agent documents; owner chooses the person | F8 | Documented 2026-12-24 for PRs #1 to #12, and 2026-12-29 for PR #13 ([test strategy](../../../../docs/test-strategy.md#who-wrote-the-pull-request-reviews)). Open: the owner chooses the human senior QA before release |
| A7 | Reconcile E01-REQ-04, E01-REQ-06 and E01-REQ-07f with what was built | Spec reconciliation | Sofia (PO) | F10 | Done 2026-12-24: the epic and story 1.1 |
| A8 | Create a story for a mutation-testing tool with a published score (OKR-6 Excellent); split from A4 because E02 does not need it | Remediation | Sofia (PO) writes; Amelia (developer) builds | F4 | Not started |

## Test gaps before E02

Scope of action A4. Status: approved by the owner on 2026-12-22; done in [PR #12](https://github.com/guilhermecampos-dev/fcampos/pull/12), merged on 2026-12-24. The [build plan](../../plan-e01-test-gaps-before-e02.md) records every break.

**Goal:** close the five missed breaks of F4 before E02 (English codebase). E02 renames all of `src/` and relies on this suite as its safety net.

**Scope:** tests only, with synthetic data. No change to `src/`.

| # | Test to add | Break that must turn it red |
| --- | --- | --- |
| 1 | A sync stores every transaction of an account with more than 50 | Save only the first batch in `emLotes` (`src/sync.js:15`) |
| 2 | A re-sync updates `natureza` when Pluggy's data changes it | Drop `natureza=?7` from the update (`src/sync.js:146`) |
| 3 | A sync reads every connected item, not only the first | Loop over the first item only (`src/sync.js:46`) |
| 4 | Investment applications and redemptions are `transferencia_interna` by `operationType` alone | Remove both operation types (`src/classificar.js:88`) |
| 5 | A refund reduces the previous month's spending in `/api/resumo` | Flip the refund sign (`src/index.js:171`) |

**Done when:**

- Each break above, applied on its own, turns at least one test red, and the build's plan records the result.
- `npm test` and `npm run test:coverage` pass with `src/` unchanged.
- The test strategy lists the new tests.

**Out of scope:** F1, F2 and F3 (A3, with E04) and the mutation-testing tool (A8).

## Decision records

One decision was proposed as a record. The other plan decisions are easy to reverse.

- **Test D1 with `node:sqlite` instead of an emulator.** Story 1.1 plan, Decision OQ-4; first used in `5b0a05f`. All integration tests depend on it, it raised the minimum Node version to 22.13, and it proves less than the real D1 would. The session log gives the reason: nothing to install or maintain. Owner's decision: approved on 2026-12-22. File: [adr-test-d1-with-node-sqlite.md](../../../../docs/decisions/adr-test-d1-with-node-sqlite.md).

## Acceptance verdict

**Machine verdict: accepted-with-open-items**, against the declared criteria. No ticket is unfinished.

| Done when | Result | Evidence |
| --- | --- | --- |
| A failing test shows a red check and cannot merge; a green PR shows coverage | Met | PR #7 failed; `develop` and `main` require `testes`, administrators included; coverage is in the CI run |
| Business-rule coverage is at least 70% and enforced | Met | Lowest file 95.79%; floor checked in F5 |
| Seven invariants map to a passing test; INV-17 maps to a known-gap test | Met | Strategy, invariant table; all tests pass |
| The suite runs in CI in under 5 minutes | Met | Whole job took 16 seconds in run `51058187238` |
| `develop` and `main` require the CI check | Met | Branch protection settings read on 2026-12-22 |
| Each known-gap test names E04 in its title and in the strategy | Met | Four tests, for INV-8, INV-14 and INV-17 |

**OKRs**

- **OKR-6 (rules covered): Good.** Every file is above 95% lines, but Excellent also needs a mutation-testing score, which does not exist.
- **OKR-8 (QA sign-off): not measured.** It is due at release. E01 delivered its part, the strategy with traceability.

**Why open items remain:** F1, F2 and F3 wait for E04. F4 is scoped in [Test gaps before E02](#test-gaps-before-e02) and shows that coverage alone overstates how much is proven. None breaks a "Done when" criterion.

**Owner's decision:** accepted with open items, 2026-12-22. The owner also approved actions A1 to A8, the plan-approval rule (A5) and the `node:sqlite` decision record. Still pending: the choice of the human senior QA (A6), due before release.

## Open questions

- Who is the human senior QA for OKR-8 (A6)? Due before release.
- Does Pluggy ever return a `next` link without a cursor, or a transaction without an amount? The answer sets the urgency of F2 and F3.
