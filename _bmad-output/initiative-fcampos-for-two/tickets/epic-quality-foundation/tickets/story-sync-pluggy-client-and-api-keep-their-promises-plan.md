---
title: 'Sync, Pluggy client and API keep their promises'
type: feature
ticket: '2'
created: '2026-12-18'
status: done
baseline_revision: '267c38092652a0362409f234bf4dd875574d74ec'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context: [src/pluggy.js, src/sync.js, src/index.js, migrations/0001_inicial.sql, migrations/0002_assinaturas_ignoradas.sql, docs/test-strategy.md, scripts/cobertura.mjs]
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-08, E01-REQ-09, E01-REQ-10, E01-REQ-11, E01-REQ-13, INV-7, INV-8, INV-11, INV-14, OKR-6, OKR-8

**Problem:** Nothing proves that the Pluggy client only reads, that a sync keeps partner edits, that a failed sync keeps stored data and is recorded, or that the API refuses unauthorized requests; the two known data-loss paths in the pending clean-up are not pinned.

**Approach:** Add a D1-compatible adapter over `node:sqlite` (story 1's OQ-4 decision) that applies every file in `migrations/` in order, and a recording mock of Pluggy passed as `fetchImpl`. Tests drive `sincronizar()` and the Worker's `fetch()` against them. Known gaps INV-8 and INV-14 assert today's behavior and name E04. Coverage scope grows to the five business-rule files; the test strategy maps every new ID.

## Boundaries & Constraints

**Always:** INV-7 (Read only), INV-8 (Partner's edit wins), INV-11 (No session, no data), INV-14 (Never fake zeros). Tests only: production code in `src/` does not change. Synthetic data only; no network (the mock is the only `fetch`). Test titles start with the REQ ID; known-gap titles contain "known gap INV-8, fixed by E04" / "known gap INV-14, fixed by E04". New identifiers in Portuguese like the files around them; comments, test titles and documents in English. `npm test` stays `node --test test/*.test.js`.

**Never:** fix the INV-8 or INV-14 gaps (E04); sign-in or sessions (E03); browser tests (E08); weaken story 1's CI gates (floor, guard, secret scan, 5-minute limit); add npm dependencies; hardcode a bank, household size or provider beyond synthetic fixture data.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-08a/b INV-7 | Full sync | 1 item, a BANK and a CREDIT account, transactions over 2 pages | Recorded requests are exactly `POST /auth`, `GET /items/…`, `GET /accounts`, `GET /v2/transactions` (×pages); every one is `POST /auth` or `GET` | — |
| E01-REQ-09a/b INV-8 | Edits then a changed sync | PATCH sets `pessoa`, `categoria_manual`, `observacao`, `apelido`, `visao`; Pluggy changes amount, description, balance, name | Five values unchanged; Pluggy-owned columns updated | — |
| E01-REQ-09c INV-8 | Pending posts under new id | Pending `p1` with edits; next sync returns only `p1-posted` | `p1` gone, `p1-posted` has no edits (known gap, E04) | — |
| E01-REQ-10a INV-14 | 500 on transactions | Stored data from an earlier sync | `transacoes` rows identical; accounts present and not zeroed | sync returns `ok: false` |
| E01-REQ-10b INV-14 | 500 on page 2 | Page 1 ok | No stored row deleted or zeroed | same |
| E01-REQ-10c INV-14 | 500 on `/auth`; on `/accounts` | Stored data | `contas` and `transacoes` identical | same |
| E01-REQ-10e | Each failure above | — | Last `sincronizacoes` row `ok = 0`, `erro` names the failing call and HTTP 500 | — |
| E01-REQ-10d INV-14 | Empty success | Stored pending rows; 200 with `results: []` | Pending rows removed (known gap, E04) | — |
| E01-REQ-11a INV-11 | Token set | No header, wrong token, token for another scheme, from localhost too | 401 `{erro}` only, no account/transaction fields; right token → 200 | — |
| E01-REQ-11b INV-11 | Token unset | Hosts `example.com`, `192.168.0.10`, `localhost.example.com` | 401 with no data; `localhost`, `127.0.0.1`, `[::1]` → 200 | — |

</frozen-after-approval>

## Code Map

- `src/pluggy.js` -- `Pluggy#chamar` sends every request through `this.fetch(url, {method, headers, body})`; `transacoes()` rebuilds the query with `after` per page; 429 retry waits real seconds (do not test). Read-only here.
- `src/sync.js` -- `sincronizar(env, {fetchImpl, agora})`: inserts a `sincronizacoes` row, upserts `itens`, `gravarConta` before `pluggy.transacoes`, upserts transactions in `db.batch`, then `removerPendentesSumidos` (deletes `PENDING` rows with `data >= dateFrom` not returned: INV-8/INV-14 gaps). On throw: `UPDATE sincronizacoes ... ok = 0, erro`. Uses `?1…?20` numbered parameters (SQLite supports them natively). Read-only here.
- `src/index.js` -- default export `{ scheduled, fetch(req, env) }`; `autorizado()` (token, else hostname in localhost/127.0.0.1/[::1]); `/api/saude` is public; routes listed in `rotear()`. `resumo()` sums `receita`, `gasto − estorno`. Read-only here.
- D1 surface used by `src/`: `prepare(sql).bind(...)` then `.run()` (reads `meta.last_row_id`), `.first()`, `.all()` (reads `results`), and `db.batch([...])`.
- `scripts/cobertura.mjs` -- `ESCOPO` array; story 1 tests in `test/cobertura.test.js`.
- `docs/test-strategy.md` -- traceability tables, known gaps, "Not covered yet" line, "npm test (Node 20.12+)".
- `package.json` -- `engines.node >=20.12`; `node:sqlite` needs Node 22.13+ without a flag (CI pins 22.22.3).

## Tasks & Acceptance

**Execution:**
- [x] `test/ajuda-d1.js` -- `criarD1()`: `DatabaseSync(':memory:')`, applies `migrations/*.sql` sorted; D1-shaped `prepare/bind/run/first/all` (plain-object rows) and transactional `batch` -- the local database (OQ-4)
- [x] `test/ajuda-pluggy.js` -- `pluggyFalso({itens, contas, paginas, falhas})` returns `{fetchImpl, chamadas}` recording `{metodo, caminho, busca}`; `falhas` maps a request key to an HTTP status; `somenteLeitura(chamadas)` asserts POST only to `/auth`
- [x] `test/sync.test.js` -- matrix rows REQ-08, -09, -10 (with fixed `agora`), each sync test also asserts `somenteLeitura`
- [x] `test/api.test.js` -- matrix rows REQ-11; positive controls; `/api/resumo` sums against the real query (closes the strategy's "monthly sums" gap); remaining routes once each for coverage
- [x] `test/pluggy.test.js` -- client error paths: non-2xx raises `ErroPluggy` with status, expired secret message, missing `apiKey`, non-JSON body
- [x] `scripts/cobertura.mjs` + `test/cobertura.test.js` -- add the three files to `ESCOPO`; test that the scope is the five business-rule files -- E01-REQ-04, OKR-6
- [x] `package.json` -- `engines.node` to `>=22.13` (node:sqlite)
- [x] `docs/test-strategy.md` -- levels, tools, scope, traceability for REQ-08a–11b and INV-7/8/11/14, known gaps INV-8/INV-14 naming E04, Node version -- E01-REQ-13

**Acceptance Criteria:**
- OKR-6: WHEN `npm run test:coverage` runs, each of the five files shall reach at least 70% line coverage.
- E01-REQ-08a: WHEN the client is temporarily changed to send `POST` to a path other than `/auth`, the read-only test shall fail (manual mutation, then revert).
- WHEN any of the INV-7, INV-8, INV-11 or INV-14 rules is temporarily broken in code, its test shall turn red (manual mutation, then revert).
- WHEN the PR's CI run finishes, the `testes` check shall be green within 5 minutes.

## Implementation Notes

- 2026-12-18: all Execution tasks done in four commits on `story/e01-2-sync-client-api`; `src/` unchanged. `npm test`: 55 pass, 0 fail (gitleaks is not installed locally, so the E01-REQ-15 tests skip). `npm run test:coverage`: exit 0; lines classificar 100%, assinaturas 100%, sync 100%, pluggy 95.79% (only the 429 retry uncovered), index 100%. Guard `--testes`: exit 0.
- Manual mutations (each reverted with `git checkout src/`): client `POST` to `/items/…` -> 11 red (INV-7, E01-REQ-08a); sync overwrites `observacao` -> 1 red, overwrites `visao` -> 1 red (INV-8); token compared by substring -> 1 red, host matched by prefix (`localhost…`, `192.168…`) -> 1 red (INV-11); failure path zeroes balances -> 4 red, deletes a stored row -> 4 red (INV-14).
- The fake's `falhas` keys may carry a query (`GET /v2/transactions?after=p1`) to fail one page only.
- `test/api.test.js` replaces the global `fetch` with the fake for the file, because `/api/sincronizar` and `scheduled()` build the client without `fetchImpl`.
- Headers are whitespace-trimmed by `Request`, so a trailing space after the token is not a distinct case; the refusal set uses lowercase `bearer` instead.
- `package-lock.json` `engines` follows `package.json` (>=22.13). README's Node 20.12 line is about `npm run testar-pluggy`, which still runs there, so it stays.
- Not done here: PR and CI run (the `testes` check under 5 minutes), and the review pass.

## Plan Change Log

## Review Triage Log

**Pass 1 (quick lens):** high 0, medium 2, low 8, false 2, maybe-false 0; none deferred. All patches applied by the implementer in commits 1577e32, 333f3c4, ae42b9b.

| # | Finding | Verdict | Route | Evidence / action |
|---|---------|---------|-------|-------------------|
| 1 | Refusal loops skip `/api/parcelas`, `/api/assinaturas`, `/api/categorias`, `POST /api/sincronizar` | medium | patch | Confirmed in `ROTAS_COM_DADOS`; added to REQ-11a/11b refusals, and a refused sync records no Pluggy call. |
| 2 | Localhost positive controls titled E01-REQ-11a run without a token | low | patch | Retitled E01-REQ-11b; strategy rows fixed. |
| 3 | 500-handler test titled E01-REQ-10e | low | patch | No sync involved; retitled "API: …". |
| 4 | Client error tests titled E01-REQ-10e | low | patch | They never record a sync; retitled "Pluggy client: …", dropped from the REQ-10e row. |
| 5 | Cursor-repeat wrapper hard-codes `GET` | medium | patch | `somenteLeitura` could not see a non-GET there; now records the real method. |
| 6 | Strategy claims `somenteLeitura()` runs in every test | low | patch | Row now names the tests that call it. |
| 7 | E01-REQ-04 row misses the new scope test | low | patch | Added. |
| 8 | English identifiers `fake*` | low | patch | Renamed to `falso*` (AGENTS.md naming rule). |
| 9 | Account PATCH with `saldo_centavos` not re-read | low | patch | Asserts 32050 after the refused edit. |
| 10 | CI acceptance criterion unmet | false | reject | Not a code defect; the PR and CI run come next. |
| 11 | Plan file uncommitted | false | reject | Mid-workflow frontmatter; committed with the built status. |
| 12 | Known-gap text says Pluggy's account values move | low | patch | The failing fake serves the seed values; reworded to what the test proves. |

**Pass 2 (review of PR #10, written by a separate agent session and published by the owner):** medium 2, low 2; all patched. Each break the review describes was reproduced in `src/`, seen to turn tests red, and reverted.

| # | Finding | Verdict | Route | Evidence / action |
|---|---------|---------|-------|-------------------|
| 1 | Failure tests seed no `PENDING` row, so a clean-up on failure goes unseen | medium | patch | Seed now holds one; the break turns 2 tests red. |
| 2 | Same date and data in both syncs hide a rewrite | medium | patch | The failing sync runs a day later with changed data; the break turns 3 tests red. |
| 3 | Clean-up scope (account, date window) untested | low | patch | New E01-REQ-10 scope test; dropping either filter turns tests red. |
| 4 | Only one write route checked without access | low | patch | All five write routes refused in REQ-11a/11b; opening any one turns 2 tests red. |

## Design Notes

The adapter keeps D1's lazy shape so `src/` runs unchanged:

```js
prepare(sql) { const st = { sql, args: [], bind: (...a) => ({ ...st, args: a }), run, first, all }; }
batch(sts) { db.exec('BEGIN'); try { sts.forEach((s) => s.run()); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } }
```

Failure tests seed the database with one successful sync, take a snapshot (`SELECT * ... ORDER BY id`), run the failing sync, and compare snapshots, so "unchanged" is exact.

## Verification

**Commands:**
- `npm test` -- expected: all pass, the two known-gap tests included
- `npm run test:coverage` -- expected: exit 0, five files ≥70%
- `node scripts/guarda-arquivos-privados.mjs --testes` -- expected: exit 0
- CI run on the PR -- expected: `testes` green under 5 minutes
