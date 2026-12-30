---
id: 3
type: story
title: "Screens and API addresses are in English and look the same"
parent: epic-english-codebase
covers: [E02-REQ-01, E02-REQ-02, E02-REQ-03, E02-REQ-10, E02-REQ-11, E02-REQ-12, E02-REQ-13, E02-REQ-14, E02-REQ-15, E02-REQ-16]
okrs: [OKR-6, OKR-8]
invariants: [INV-3, INV-4, INV-7, INV-8, INV-11]
context: [_bmad-output/initiative-fcampos-for-two/tickets/epic-english-codebase/naming-map.md, docs/test-strategy.md]
after: [2]
refined: true
hitl: false
risk: medium
---

# Screens and API addresses are in English and look the same

## Description

The interface code, the API routes and parameters, and the screen addresses use English names. The couple sees the same screens, in Portuguese.

## Requirements

- **E02-REQ-01c — Interface code in English:** The files in `public/` shall use English for every identifier, style class, element ID, file name and comment.
- **E02-REQ-02c — Addresses and parameters:** The API and the screens shall use the names in the naming map, section "Addresses and parameters".
- **E02-REQ-02e — Sync command:** The `npm run sync` command shall call the new sync route.
- **E02-REQ-03a — Same text:** WHEN a screen opens on the same data, FCampos shall show the same Portuguese text and amounts as before this story.
- **E02-REQ-03b — Same actions:** WHEN a partner uses a filter, search, edit, month, view or subscription control, FCampos shall give the same result as before this story.
- **E02-REQ-10a — Old routes answer 404:** IF a request with valid access uses an old Portuguese route, THEN the API shall answer 404 without financial data.
- **E02-REQ-10b — New routes protected:** IF a request without valid access uses any new route except `/api/health`, THEN the API shall answer 401 without financial data.
- **E02-REQ-10c — Health check stays public:** WHEN a request without valid access uses `/api/health`, the API shall answer 200 without financial data.
- **E02-REQ-11a — Old addresses safe:** IF a browser opens an old screen address, THEN FCampos shall show the Summary (Resumo) screen with its month and view controls and active menu item.
- **E02-REQ-12d — API tests kept:** The test suite shall hold every E01 test of the API under the new routes, with its requirement and invariant IDs.
- **E02-REQ-13b — Access breaks still caught:** IF a break of INV-7 or INV-11 recorded in E01 is applied to the renamed routes, THEN the test suite shall fail.
- **E02-REQ-14c — Coverage kept:** The coverage check shall report each of the five business-rule files at 95% lines or more.
- **E02-REQ-15e — Checks green:** CI shall pass every check on this story's pull request without a change to what the checks accept.
- **E02-REQ-16c — Living documents:** `AGENTS.md`, `README.md`, the test strategy and open epics shall cite the new routes, parameters and screen addresses.
- **E02-REQ-16g — Language rule:** The naming rule in `AGENTS.md` shall state which parts of the code are already in English.

## Invariants & Boundaries

- Binding invariants: `INV-3` (Not spending), `INV-4` (Refunds and yields), `INV-7` (Read only), `INV-8` (Partner's edit wins), `INV-11` (No session, no data)
- Must not change: the saved preference key `fcampos.visao`, JSON fields, parameter values such as `casa` and `gasto`, stored data and `migrations/` (story 4).
- Must not change: escaping of every value placed in HTML, whatever the escape function is called.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-01c, -02c | `public/`, routes in `src/index.js` | No Portuguese left except shown text, data names and the map's exceptions | Search and review in the PR |
| E02-REQ-02e | `npm run sync` against a scratch server with no Pluggy settings | The recorded sync failure, not "Rota não encontrada." | Command line; read the answer, since the command exits 0 either way |
| E02-REQ-03a | The five screens on one synthetic database, with each view selected (Tudo, Casa, Pessoal), `develop` and branch, phone and desktop sizes | Identical visible text and no visual difference | Text comparison and screenshots |
| E02-REQ-03b | Each filter, search, month and view change; edit a transaction, an account and a card; ignore and restore a subscription; a failed sync | Same result on both versions; the edits are stored | By hand in a browser, on synthetic data |
| E02-REQ-10a | Every old route, `/api/saude` included, with valid access | 404, no financial data | Automated test |
| E02-REQ-10c | `/api/health` without a token and off localhost | 200, no financial data | Automated test |
| E02-REQ-10b | Every other new read and write route, without a token and off localhost | 401, nothing changed or returned | Automated test |
| E02-REQ-11a | `#/resumo`, `#/lancamentos` and the other old addresses | The Summary screen, both controls visible, its menu item active | By hand in a browser |
| E02-REQ-12d, -13b | Test list; the access and read-only breaks in the test strategy | Same number of tests or more; every earlier test has a counterpart; no expected value changed except routes and parameters; each break turns a test red | `npm test`; scratch copy of `src/` |
| E02-REQ-14c, -15e | The story's PR | Five files at 95% or more; all checks green | CI job summary |
| E02-REQ-16c, -16g | Living documents, the naming rule in `AGENTS.md` included | Every cited name exists | Search and review in the PR |

Verify: On the same synthetic database, the five screens show the same text and amounts before and after, and every action on them still works. Someone other than the builder (a person or a separate agent session) chooses deliberate breaks of each invariant touched. Each break, applied on its own to a scratch copy of `src/`, turns at least one test red. The plan records every break as caught or missed, and a missed break is fixed or accepted with a reason.

## References

- parent — _bmad-output/initiative-fcampos-for-two/tickets/epic-english-codebase/epic-english-codebase.md, sections Requirements, Invariants, Notes
- naming map — _bmad-output/initiative-fcampos-for-two/tickets/epic-english-codebase/naming-map.md, section Addresses and parameters (story 3)
- test strategy — docs/test-strategy.md, sections Deliberate breaks, Traceability

## Notes

- Decision: 2026-12-29 — no automated test covers `public/` until E08, so the before-and-after comparison is the only proof of the screens. It runs from a scratch copy with its own synthetic database and no `.dev.vars`, so it never opens the owner's data or contacts Pluggy.
- Decision: 2026-12-29 — no redirects from old routes: `public/` is the only consumer and changes in the same pull request.
