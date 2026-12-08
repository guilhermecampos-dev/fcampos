---
id: 2
type: story
title: "Sync, Pluggy client and API keep their promises"
parent: epic-quality-foundation
covers: [E01-REQ-08, E01-REQ-09, E01-REQ-10, E01-REQ-11, E01-REQ-13]
okrs: [OKR-6, OKR-8]
invariants: [INV-7, INV-8, INV-11, INV-14]
context: [src/pluggy.js, src/sync.js, src/index.js, migrations/0001_inicial.sql, migrations/0002_assinaturas_ignoradas.sql]
after: [1]
refined: true
hitl: false
risk: medium
---

# Sync, Pluggy client and API keep their promises

## Description

Tests with a mocked Pluggy and a local database prove that the Pluggy client only reads, partner edits survive a sync, a failed sync destroys no data, and the API gives no data without access. Two data-loss paths found in review are pinned as known gaps for E04. The tests extend story 1's coverage scope to the sync, client and API files.

## Requirements

- **E01-REQ-08a — Read-only client:** IF the Pluggy client sends a request that is neither `POST` to `/auth` nor a `GET`, THEN the test suite shall fail.
- **E01-REQ-08b — Full sync recorded:** WHEN a full sync runs against the mocked Pluggy, the test suite shall check the method and path of every request.
- **E01-REQ-09a — Transaction edits survive:** The test suite shall verify that syncing a changed transaction keeps partner-set `pessoa`, `categoria_manual` and `observacao`.
- **E01-REQ-09b — Account edits survive:** The test suite shall verify that a sync of a changed account keeps its partner-set `apelido` and `visao` values.
- **E01-REQ-09c — Pending-to-posted gap pinned (INV-8):** The test suite shall assert that a pending transaction posted under a new id loses its edits, named "known gap INV-8, fixed by E04".
- **E01-REQ-10a — Error on transactions:** IF the transactions call fails, THEN the test suite shall verify that no stored transaction is deleted or changed.
- **E01-REQ-10b — Error on a later page:** IF page 2 fails after page 1 succeeded, THEN the test suite shall verify that no stored account or transaction is deleted or zeroed.
- **E01-REQ-10c — Error on auth or accounts:** IF the mocked Pluggy fails on `/auth` or on the accounts call, THEN the test suite shall verify that no stored account or transaction changes.
- **E01-REQ-10e — Failure is visible:** WHEN a sync fails, the test suite shall verify that the sync is recorded with `ok = 0` and the error.
- **E01-REQ-10d — Empty-success gap pinned (INV-14):** The test suite shall assert today's removal of stored pending rows after an empty successful response, named "known gap INV-14, fixed by E04".
- **E01-REQ-11a — Token required:** IF `API_TOKEN` is set and an `/api` request lacks the matching token, THEN the test suite shall verify a 401 without financial data.
- **E01-REQ-11b — Localhost only:** IF `API_TOKEN` is unset and an `/api` request comes from a non-localhost host, THEN the test suite shall verify a 401 without financial data.
- **E01-REQ-13 (OKR-8) — Strategy updated:** WHEN this story's tests land, the test strategy shall map each requirement ID above and INV-7, INV-8, INV-11 and INV-14 to tests.

## Invariants & Boundaries

- Binding invariants: `INV-7` (Read only), `INV-8` (Partner's edit wins), `INV-11` (No session, no data), `INV-14` (Never fake zeros)
- Coverage scope: this story adds `src/sync.js`, `src/pluggy.js` and `src/index.js` to story 1's scope; the 70% floor applies to all five files once it lands.
- Must not change: production behavior of the sync, the Pluggy client or the API; this story adds tests only.
- Must not change: the CI workflow's gates from story 1 (coverage floor, private-file and secret checks, 5-minute limit).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-08a, -08b | Full sync against the mocked Pluggy | Every recorded request is `POST /auth` or a `GET` | Automated test |
| E01-REQ-08a (negative) | Client temporarily changed to send `POST` to a path other than `/auth` | The read-only test fails | Manual mutation, then revert |
| E01-REQ-09a, -09b | Partner sets `pessoa`, `categoria_manual`, `observacao`, `apelido`, `visao`; Pluggy then changes the same transaction and account | The five values are unchanged after sync | Automated test on a local database |
| E01-REQ-09c | Pending transaction with partner edits; next sync returns it as posted under a new id | Test passes while asserting today's loss; name says "known gap INV-8, fixed by E04" | Automated test on a local database |
| E01-REQ-10a | HTTP 500 on the transactions call | Transactions keep their rows and amounts; accounts are not deleted or zeroed (the account write before the call is expected) | Automated test on a local database |
| E01-REQ-10b | Page 1 succeeds, page 2 returns HTTP 500 | No stored row deleted or zeroed | Automated test on a local database |
| E01-REQ-10c | HTTP 500 on `/auth`; separately on the accounts call | No stored account or transaction changes | Automated test on a local database |
| E01-REQ-10e | Each failure case above | A sync record with `ok = 0` and the error text | Automated test on a local database |
| E01-REQ-10d | HTTP 200 with empty results while pending rows are stored | Test passes while asserting today's removal; name says "known gap INV-14, fixed by E04" | Automated test on a local database |
| E01-REQ-11a | `API_TOKEN` set; request with no or a wrong bearer token | 401; body has no account or transaction data | Automated test |
| E01-REQ-11b | `API_TOKEN` unset; request host is not localhost | 401; body has no account or transaction data | Automated test |
| E01-REQ-13 | Test strategy document | Each ID and invariant names its test; known gaps name E04 | Review in the PR |

Verify: In the pull request's CI run the new tests pass and coverage of the five business-rule files is at least 70%; temporarily breaking any of the four rules in code turns its test red.

## References

- parent — _bmad-output/initiative-fcampos-for-two/tickets/epic-quality-foundation/epic-quality-foundation.md, sections Invariants, Requirements, Notes
- prd — _bmad-output/initiative-fcampos-for-two/prd-fcampos-for-two/prd-fcampos-for-two.md, section Invariants (INV-7, INV-8, INV-11, INV-14)

## Notes

- Open question: how the tests run a local D1 database (for example Miniflare or an SQLite adapter) — settled by the test-stack decision in story 1 (OQ-4). The local database applies every file in `migrations/` in order.
- Decision: 2026-12-08 — the pending-to-posted edit loss (INV-8) and the empty-success pending removal (INV-14) both come from the pending clean-up in the sync; E01 pins them as known gaps and E04 fixes them (see the epic Notes).
- Assumption: INV-11 is proven against today's access rule (localhost only, or `API_TOKEN` when set) until E03 adds sign-in; see the epic Notes.
