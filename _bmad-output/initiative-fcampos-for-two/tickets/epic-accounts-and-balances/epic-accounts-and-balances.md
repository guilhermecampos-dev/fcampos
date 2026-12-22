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

## Boundaries

- Non-goal: scope owned by sibling epics in the initiative's tickets.toml.

## References

- parent — _bmad-output/initiative-fcampos-for-two/initiative-fcampos-for-two.md, section Capabilities
- prd — _bmad-output/initiative-fcampos-for-two/prd-fcampos-for-two/prd-fcampos-for-two.md, section Epic map (E04)

## Notes

- Decision: 2026-12-08 — E04 fixes INV-17: a deposit into C6 from either partner's account outside FCampos (Inter, BRB) counts as income, and only transfers between two connected accounts are internal (INV-3). It flips E01 story 1's known-gap INV-17 test to assert the correct result. Source: E01 epic Notes, `Source conflict:` line.
- Decision: 2026-12-16 — The INV-17 fix follows the PRD design rule (Scope and non-goals). A household account is a connected account owned by a member; who owns each account is a setting. Money comes from outside the household when the sending account is not a household account: a connected account that is hidden because its owner is not a member counts as outside, not internal, and so does any account of a non-member. E04 decides this by comparing the sender's bank code, branch and account number from the Pix with the stored data of each household account; no bank name, bank code or account id is fixed in source code. The shared account (today C6) is a setting. The `contas` table stores only `numero` today, so E04 needs a new migration for the bank code, the branch and the owner. E04 adds a test for the hidden non-member account. E01's 07c (XP to C6, both household accounts, stays internal) and 07g (Inter to C6) differ only by whether the origin is a household account.
- Decision: 2026-12-08 — E04 also fixes the second INV-17 cause: the `/pagamento recebido/` description match must apply to cards only, not to a Pix into C6.
- Decision: 2026-12-08 — E04 fixes the two sync gaps E01 pins: partner edits lost when a pending transaction posts under a new id (INV-8), and stored pending rows removed after an empty successful response (INV-14).
- Pending from E01: 2026-12-22 — The [E01 retrospective](../epic-quality-foundation/epic-quality-foundation-retrospective.md#readiness-for-e04) found gaps that this epic must cover: the main INV-17 known-gap test may stay green after the fix (F1), an incomplete transaction list deletes pending rows (F2), and a missing amount or balance overwrites the stored value (F3). Its action A3, approved and not started, adds them to this epic, together with the sender's branch and account number missing from the 07c and 07g test data.
- Open question: how to classify money leaving C6 for Inter or BRB (the mirror of INV-17) — spending, a transfer, or a reduction of income?
- Open question: the mother's Mercado Pago checking account is connected but hidden (INV-6); transfers between it and C6 would count as internal. Should they count as income or spending instead, and how is that shown without showing the account?
