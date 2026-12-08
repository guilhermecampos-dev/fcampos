---
id: 2
type: story
title: "Sync, Pluggy client and API keep their promises"
parent: epic-quality-foundation
covers: [E01-REQ-08, E01-REQ-09, E01-REQ-10, E01-REQ-11, E01-REQ-13]
okrs: [OKR-6, OKR-8]
invariants: [INV-7, INV-8, INV-11, INV-14]
context: [src/pluggy.js, src/sync.js, src/index.js, migrations/0001_inicial.sql]
after: [1]
refined: true
hitl: false
risk: medium
---

# Sync, Pluggy client and API keep their promises

## Description

Tests with a mocked Pluggy and a local database prove that the Pluggy client only reads, partner edits survive a sync, a failed sync destroys no data, and the API gives no data without access. These tests run in the CI that story 1 builds and raise business-rule coverage toward OKR-6.

## Requirements

- **E01-REQ-08 — Read-only client:** IF the Pluggy client sends a request other than `POST /auth` or a GET to the mocked Pluggy, THEN the test suite shall fail.
- **E01-REQ-08 — Full sync recorded:** WHEN a full sync runs against the mocked Pluggy, the test suite shall check the method of every request the client sends.
- **E01-REQ-09 — Transaction edits survive:** The test suite shall verify that a sync of a changed transaction keeps its partner-set `pessoa`, `categoria_manual` and `observacao` values.
- **E01-REQ-09 — Account edits survive:** The test suite shall verify that a sync of a changed account keeps its partner-set `apelido` and `visao` values.
- **E01-REQ-10 — Failed sync keeps data:** IF the mocked Pluggy fails during a sync, THEN the test suite shall verify that no stored account or transaction is deleted or zeroed.
- **E01-REQ-11 — Token required:** IF `API_TOKEN` is set and an `/api` request lacks the matching token, THEN the test suite shall verify a 401 without financial data.
- **E01-REQ-11 — Localhost only:** IF `API_TOKEN` is unset and an `/api` request comes from a non-localhost host, THEN the test suite shall verify a 401 without financial data.
- **E01-REQ-13 (OKR-8) — Strategy updated:** WHEN this story's tests land, the test strategy shall map INV-7, INV-8, INV-11 and INV-14 to the tests that prove them.

## Invariants & Boundaries

- Binding invariants: `INV-7` (Read only), `INV-8` (Owner's word wins), `INV-11` (No session, no data), `INV-14` (Never fake zeros)
- Must not change: production behavior of the sync, the Pluggy client or the API; this story adds tests only.
- Must not change: the CI workflow's gates from story 1 (coverage floor, secret check, 5-minute limit).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-08 | Full sync against the mocked Pluggy | Every recorded request is `POST /auth` or GET | Automated test |
| E01-REQ-08 (negative) | Client code temporarily changed to send a PUT | The read-only test fails | Manual mutation, then revert |
| E01-REQ-09 | Partner sets `pessoa`, `categoria_manual`, `observacao`, `apelido`, `visao`; Pluggy then changes the same transaction and account | The five values are unchanged after sync | Automated test on a local database |
| E01-REQ-10 | Mocked Pluggy returns HTTP 500 on the transactions call | Stored accounts and transactions keep their rows and amounts | Automated test on a local database |
| E01-REQ-11 | `API_TOKEN` set; request with no or a wrong bearer token | 401; body has no account or transaction data | Automated test |
| E01-REQ-11 | `API_TOKEN` unset; request host is not localhost | 401; body has no account or transaction data | Automated test |
| E01-REQ-13 | Test strategy document | Rows for INV-7, INV-8, INV-11, INV-14 name passing tests | Review in the PR |

Verify: In the pull request's CI run the new tests pass; temporarily breaking any one of the four rules in code turns its test red.

## References

- parent — _bmad-output/initiative-fcampos-for-two/tickets/epic-quality-foundation/epic-quality-foundation.md, sections Invariants, Requirements
- prd — _bmad-output/initiative-fcampos-for-two/prd-fcampos-for-two/prd-fcampos-for-two.md, section Invariants (INV-7, INV-8, INV-11, INV-14)

## Notes

- Open question: how the tests run a local D1 database (for example Miniflare or an SQLite adapter) — settled by the test-stack decision in story 1 (OQ-4).
- Assumption: INV-11 is proven against today's access rule (localhost only, or `API_TOKEN` when set) until E03 adds sign-in; see the epic Notes.
