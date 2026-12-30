<!-- bmad:context -->
<!-- Verified 2026-12-07 against 7beacab. Managed by bmad-project-context; edits inside this block are replaced on refresh. Keep anything you want preserved outside the markers. -->

## FCampos

Personal finance web app for a couple, fed automatically by Brazilian Open Finance through Meu Pluggy (Pluggy's free personal API) — no manual entry. Cloudflare Worker + D1 (SQLite), plain ES modules with no build step, static UI in `public/`. Planning artifacts live in `_bmad-output/`; product context and API reference in `README.md`.

## Policy

- Never read, print, or commit `.env` or `.dev.vars`; to check configuration, compare variable names with `.env.example`.
- Never commit `data/` or `.wrangler/` — they hold the owner's real financial data. Tests, fixtures, docs, and screenshots use synthetic data only.
- Pluggy access is read-only: only `POST /auth` and GET calls. Never add calls that create, update, or delete anything at Pluggy.
- Never deploy, run `wrangler secret put`, or set up a public URL without the owner's approval and an `API_TOKEN` (or Cloudflare Access) in place.
- Never contact Pluggy, accept paid plans, or move the Pluggy app to production on the owner's behalf.
- Branches: one branch per story, cut from `develop` and merged into `develop` through a PR; `main` only receives `develop` through a release PR when a release closes. Never commit directly to `develop` or `main`.
- Commit every meaningful change (new file, feature, fix, config, migration, or document) as soon as it is complete and `npm test` passes — small, focused commits on the story branch; never end a task with finished work uncommitted. Run `git status` before committing and stage files by name, never secrets or real data.
- Plan approval: an agent may approve its own plan only when the plan's `risk` is low, and says so in its report. Medium-risk and high-risk plans wait for the owner, even when the ticket is `hitl: false`. `bmad-build-auto` never waits for approval, so do not use it on medium-risk or high-risk tickets, and stop it if its plan scores above low.
- Commit messages and generated documents in English; talk to the owner in Brazilian Portuguese.

## Where things are

- Pluggy client: `src/pluggy.js`; sync into D1: `src/sync.js`; classification rules: `src/classificar.js`; subscription detection: `src/assinaturas.js`; API routes and cron: `src/index.js`.
- Schema changes go in a new numbered file in `migrations/`; never edit an applied migration.

## Running and verifying

- Run tests with `npm test`; `node --test test/` fails with MODULE_NOT_FOUND here.
- Before `npm run dev`, apply migrations with `npm run db:migrate` (local D1 only) and create `.dev.vars` from the `PLUGGY_` lines of `.env` (README).
- With the dev server up, `npm run sync` pulls real data; prefer the tests or a mocked `fetchImpl` while iterating.

## Conventions that differ from defaults

- Never fix a bank, bank code, account, number of household members or data provider in source code; they come from data or settings (PRD, Scope and non-goals, design rule). Named banks may appear in tests as examples.
- Money is integer cents (`*_centavos`), dates are `YYYY-MM-DD` in America/Sao_Paulo — use `paraCentavos` and `dataLocal` from `src/classificar.js`.
- Sign rules differ by account: on checking accounts outflows are negative; on credit cards purchases are positive and payments negative. `classificar()` normalizes this; never compare raw Pluggy amounts across account types.
- Bill payments (fatura, the credit card bill) and transfers between the owner's own accounts are neither spending nor income; refunds (estorno) reduce spending; yields (rendimentos) stay out of income.
- Sync must never overwrite user-owned columns (`pessoa`, `categoria_manual`, `observacao`, `apelido`, `visao`).
- Every value interpolated into HTML in `public/app.js` goes through `esc()`.
- Already in English (E02 story 1): the npm commands, `scripts/`, the tests of those scripts with `test/helper-git.js`, the CI workflow and `README.md`; keep them in English. Still in Portuguese until the later E02 stories: identifiers in `src/`, `public/`, `migrations/`, `wrangler.toml` and the other tests and helpers; there, match the file you are editing. New code comments and new test titles are in English; existing Portuguese comments and test titles stay until their story. Text the couple reads, including the terminal output of `npm run try-pluggy`, stays in Portuguese.

## Known pitfalls

- In the Worker, wrap `fetch` (`(...a) => fetch(...a)`) before storing it on an object — calling it as a method throws "Illegal invocation".
- Pluggy v2 transaction pagination: rebuild the full query (dateFrom and the rest) plus `after` on every page; following `next` alone drops the date filter.
- Don't use CSS `text-transform: capitalize` on dates — it yields "Dezembro De 2026"; capitalize in JS (`inicialMaiuscula`).

<!-- /bmad:context -->
