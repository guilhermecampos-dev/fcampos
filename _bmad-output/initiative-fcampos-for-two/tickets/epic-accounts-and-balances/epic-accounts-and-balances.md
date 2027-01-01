---
type: epic
title: "Accounts and balances"
parent: initiative-fcampos-for-two
covers: ['E04', 'CAP-1', 'CAP-2', 'CAP-3']
okrs: ['OKR-2', 'OKR-4']
invariants: [INV-3, INV-8, INV-14, INV-17]
sources: [_bmad-output/initiative-fcampos-for-two/initiative-fcampos-for-two.md, _bmad-output/initiative-fcampos-for-two/prd-fcampos-for-two/prd-fcampos-for-two.md]
companions: []
after: ['epic-installable-app-and-access']
refined: false
risk: medium
---

# Accounts and balances

## Description

Either partner checks each account's balance and how much can still be spent this month from a phone. Scope and saved notes: the PRD [Epic map](../../prd-fcampos-for-two/prd-fcampos-for-two.md#epic-map), entry E04.

## Outcome

Either partner checks each account's balance and how much can still be spent this month from a phone.

## Done when

- The "Done when" line of E04 in the PRD Epic map holds.
- The E01 known-gap tests for INV-8, INV-14 and INV-17 assert the correct behavior and pass.
- An incomplete transaction list, a missing amount and a missing balance never delete or overwrite stored data, each proven by a test (INV-14).

## Boundaries

- Non-goal: scope owned by sibling epics in the initiative's tickets.toml.

## References

- parent — _bmad-output/initiative-fcampos-for-two/initiative-fcampos-for-two.md, section Capabilities
- prd — _bmad-output/initiative-fcampos-for-two/prd-fcampos-for-two/prd-fcampos-for-two.md, section Epic map (E04)

## Notes

- Decision: 2026-12-08 — E04 fixes INV-17: a deposit into the shared account from either partner's account outside FCampos counts as income, and only transfers between two connected accounts are internal (INV-3). It flips E01 story 1's known-gap INV-17 test to assert the correct result. Source: E01 epic Notes, `Source conflict:` line.
- Decision: 2026-12-16 — The INV-17 fix follows the PRD design rule (Scope and non-goals). A household account is a connected account owned by a member; who owns each account is a setting. Money comes from outside the household when the sending account is not a household account: a connected account that is hidden because its owner is not a member counts as outside, not internal, and so does any account of a non-member. E04 decides this by comparing the sender's bank code, branch and account number from the Pix with the stored data of each household account; no bank name, bank code or account id is fixed in source code. The shared account is a setting. The `contas` table stores only `numero` today, so E04 needs a new migration for the bank code, the branch and the owner. E04 adds a test for the hidden non-member account. E01's 07c (XP to C6, both household accounts, stays internal) and 07g (Inter to C6) differ only by whether the origin is a household account.
- Decision: 2026-12-08 — E04 also fixes the second INV-17 cause: the `/pagamento recebido/` description match must apply to cards only, not to a Pix into the shared account.
- Decision: 2026-12-08 — E04 fixes the two sync gaps E01 pins: partner edits lost when a pending transaction posts under a new id (INV-8), and stored pending rows removed after an empty successful response (INV-14).
- Decision: 2026-12-22 — from the [E01 retrospective](../epic-quality-foundation/epic-quality-foundation-retrospective.md#readiness-for-e04), action A3. E04 also covers the points below. For each data-loss case, first pin today's behavior in a known-gap test, then fix it and flip the test.
  - INV-17 test (F1): the main E01-REQ-07g test calls `classificar(t, conta)` without the household accounts, so it can stay green after the fix. Update it to pass them, and do not rely on it turning red.
  - Incomplete transaction list (F2, INV-14): a `next` link without an `after` cursor, a repeated cursor or the 200-page limit ends the read without an error, and the sync then deletes stored pending rows missing from the partial list. The client test that asserts the silent stop (`test/pluggy.test.js`) changes with the fix.
  - Missing amount (F3, INV-14): a transaction without an amount is stored as `0`, and a re-sync replaces a correct amount with `0`.
  - Missing balance (F3, INV-14): an account returned without a balance replaces the stored balance with `null`.
  - Sender data: the 07c and 07g test payers have only the bank code (`routingNumber`). Add the branch and account number, or the sender rule above cannot match XP as a household account.
- Decision: 2026-12-22 — stories that test an invariant carry the deliberate-break rule in their `Verify` line ([test strategy](../../../../docs/test-strategy.md#deliberate-breaks)).
- Open question: how to classify a Pix that arrives without the sender's branch or account number, which the sender rule needs — income, internal transfer, or a case for a partner to settle by hand?
- Open question: how to classify money leaving the shared account for a partner's account outside FCampos (the mirror of INV-17) — spending, a transfer, or a reduction of income?
- Open question: a connected account of a non-member is hidden (INV-6). Money it sends to the shared account comes from outside the household and is not internal, by the 2026-12-16 decision on hidden accounts of non-members. Two points stay open: how to show that money without exposing the account, and how to classify money leaving the shared account for that account.
