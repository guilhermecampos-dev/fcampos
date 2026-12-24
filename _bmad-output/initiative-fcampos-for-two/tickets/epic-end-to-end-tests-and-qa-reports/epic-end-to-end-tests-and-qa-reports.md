---
type: epic
title: "End-to-end tests and QA reports"
parent: initiative-fcampos-for-two
covers: ['E08', 'CAP-9']
okrs: ['OKR-7', 'OKR-8']
invariants: [INV-2]
sources: [_bmad-output/initiative-fcampos-for-two/initiative-fcampos-for-two.md, _bmad-output/initiative-fcampos-for-two/prd-fcampos-for-two/prd-fcampos-for-two.md]
companions: []
after: ['epic-installable-app-and-access', 'epic-bills-checklist', 'epic-month-end-review']
refined: false
risk: medium
---

# End-to-end tests and QA reports

## Description

Journeys UJ-1 to UJ-4 pass end-to-end in CI on phone and desktop sizes, and both QA reviews are held. Scope and saved notes: the PRD [Epic map](../../prd-fcampos-for-two/prd-fcampos-for-two.md#epic-map), entry E08.

## Outcome

Journeys UJ-1 to UJ-4 pass end-to-end in CI on phone and desktop sizes, and both QA reviews are held.

## Done when

- The "Done when" line of E08 in the PRD Epic map holds.

## Boundaries

- Non-goal: scope owned by sibling epics in the initiative's tickets.toml.

## References

- parent — _bmad-output/initiative-fcampos-for-two/initiative-fcampos-for-two.md, section Capabilities
- prd — _bmad-output/initiative-fcampos-for-two/prd-fcampos-for-two/prd-fcampos-for-two.md, section Epic map (E08)

## Notes

- Decision: 2026-12-08 — E08 proves INV-2 (One rule set) across screens, alerts, reports and exports; E01 left it out because today there is one classifier and one consumer. Source: E01 epic Notes.
- Decision: 2026-12-22 — stories that test INV-2 carry the deliberate-break rule in their `Verify` line ([test strategy](../../../../docs/test-strategy.md#deliberate-breaks)).
