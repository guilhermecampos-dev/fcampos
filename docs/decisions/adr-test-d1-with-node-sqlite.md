# Test D1 with `node:sqlite` instead of an emulator

Story E01-1 had to choose a local database for the integration tests of the sync and the API (open question OQ-4). On 2026-12-10 the owner approved a test stack built on Node's own tools, with `node:sqlite` as the database. The alternative named in story E01-2 was a D1 emulator such as Miniflare. The recorded reason for the stack is that it adds nothing to install or maintain. `criarD1()` in `test/ajuda-d1.js` applies every file in `migrations/` in order and copies the D1 statement interface, so `src/` runs unchanged. The cost is fidelity: the tests prove the SQL and the sync logic, but not the behavior of the real D1 service. The choice also raised the minimum Node version to 22.13. Every integration test depends on this helper, so a change of database means a new helper with the same interface.

- **Plan:** [story E01-1](../../_bmad-output/initiative-fcampos-for-two/tickets/epic-quality-foundation/tickets/story-every-pr-proves-the-money-rules-in-ci-plan.md), Decision (OQ-4)
- **Commit:** `5b0a05f` (story E01-2, first use)
- **Requirements served:** E01-REQ-09, E01-REQ-10, E01-REQ-11 (INV-8, INV-14, INV-11)
