- source_plan: `_bmad-output/initiative-fcampos-for-two/tickets/epic-quality-foundation/tickets/story-every-pr-proves-the-money-rules-in-ci-plan.md`
  summary: Reconcile AGENTS.md "identifiers and comments are in Portuguese" with the owner's instruction to write code comments in English while identifiers stay Portuguese until E02.
  evidence: E01-1 new scripts and tests carry English comments and test titles per the owner's brief, which contradicts the current AGENTS.md wording.
  resolved: 2026-12-15 — owner decided code comments are in English; identifiers stay in Portuguese until E02. AGENTS.md updated on the E01-1 branch (PR #6).
- source_plan: `_bmad-output/initiative-fcampos-for-two/tickets/epic-english-codebase/tickets/story-commands-ci-checks-and-readme-are-in-english-plan.md`
  summary: Add a repeatable test of `scripts/try-pluggy.mjs` against a local fake server, and handle a non-numeric `PLUGGY_DAYS`, a `Retry-After` date, more than 100 pages and a null description.
  evidence: No test loads the script, so a wrong field name or a non-GET request would stay green. The four input cases were carried over unchanged from the old script.
- source_plan: `_bmad-output/initiative-fcampos-for-two/tickets/epic-english-codebase/tickets/story-commands-ci-checks-and-readme-are-in-english-plan.md`
  summary: Test that the guard's `--tests` mode fails on a private read, and that the CI changed-checks pattern matches every check script; consider adding `package.json` and the check tests to the pattern.
  evidence: Every script test uses `--diff`, and CI runs `--tests` only on a clean tree. No test reads the pattern in `ci.yml`, and a miss is silent.
- source_plan: `_bmad-output/initiative-fcampos-for-two/tickets/epic-english-codebase/tickets/story-commands-ci-checks-and-readme-are-in-english-plan.md`
  summary: Complete the English README for outside readers: one Node version (22.13 or newer), how the project is checked, and a link to the test strategy.
  evidence: The README gives only Node 20.12, while `package.json` requires 22.13; it does not mention `scripts/`, CI or `docs/test-strategy.md`.
- source_plan: `_bmad-output/initiative-fcampos-for-two/tickets/epic-english-codebase/tickets/story-commands-ci-checks-and-readme-are-in-english-plan.md`
  summary: Decide whether `README.md` and `.env.example` should keep the couple's own details (holder's name, each partner's bank) or use neutral wording.
  evidence: The text is in a public repository and the product is meant for any household; it was translated as it stood.
  resolved: 2027-01-01 — owner chose neutral wording in every current file, not only the README. Bank names stay only as examples in tests and in the documents that describe them.
