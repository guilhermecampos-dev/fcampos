---
title: "FCampos for Two"
template: prd
version: 1.6.2
status: final
created: "2026-12-07"
updated: "2027-01-01"
sources: [AGENTS.md, README.md, src/, public/]
---

# FCampos for Two

## Table of Contents

- [Problem and users](#problem-and-users)
- [OKRs](#okrs)
- [Scope and non-goals](#scope-and-non-goals)
- [Invariants](#invariants)
- [Shared nouns and seams](#shared-nouns-and-seams)
- [Journeys](#journeys)
- [Capabilities Matrix](#capabilities-matrix)
- [Epic map](#epic-map)
- [Deferred decisions and risks](#deferred-decisions-and-risks)

## Problem and users

Readers: the owner, the AI agents that build each epic, and portfolio reviewers. Builds on the working local app described in [AGENTS.md](../../../AGENTS.md) and [README.md](../../../README.md).

**Problem.** FCampos already syncs the owner's bank data through Meu Pluggy (a free personal Open Finance API) and shows spending, subscriptions and installments — but only on the owner's Mac. The couple cannot follow their shared money together on their phones, and the code has no proof of quality that a portfolio reviewer could trust.

**What this is.** The step from a local web prototype to an app installed on both partners' phones as a home-screen icon (no App Store or Play Store release: both charge a fee), backed by a quality foundation, while a responsive web version stays available. The base must not block a commercial product later; no commercial feature is built now (see **Commercial path (OQ-10)**).

**Users.**
- **Owner:** holds every connected account under one CPF (Brazilian individual taxpayer id); connects the banks, tunes categories, and wants a portfolio-grade project.
- **Second partner:** follows the couple's money from their own phone and sees every account the owner sees.
- **Non-users:** other households, until a commercial decision is made.

## OKRs

What must be proven: at least the basics of the whole proposal. Judged by the owner, by the second partner as a tester, and by a senior QA reviewer. Bands agreed by the owner on 2026-12-07 as deliberately high standards.

**Objective 1 — The couple runs their money from FCampos, not from spreadsheets.**

| ID | Measure | Today | Passable | Good | Excellent | How and when measured | Epics |
|---|---|---|---|---|---|---|---|
| **OKR-1 — Spreadsheet retired** | Consecutive months of bills handled only in FCampos | 0 (Excel) | 1 month | 2 months | 3 months and the spreadsheet deleted | Owner confirms at each month-end review | E05 |
| **OKR-2 — Both partners use it** | Days per week the second partner opens the app | 0 | 2 | 4 | Every day | Per-user access log, read weekly | E03, E04 |
| **OKR-3 — Bills check themselves** | Share of paid bills the app checked off with no manual fix | n/a | 70% | 90% | 98% | Monthly count of automatic vs manual checks | E05 |
| **OKR-4 — Totals match the bank** | Monthly spending difference vs bank statements (shared account + credit card) | not measured | ≤ R$ 10 | ≤ R$ 1 | Exact for 3 months in a row | Owner reconciles once a month | E04 |
| **OKR-5 — Alerts arrive** | Transactions alerted within 1 h after the sync that brought them | n/a | 95% | 99% | 100% | Alert log vs synced transactions, weekly | E06 |

**Objective 2 — Quality a senior QA would sign off on.**

| ID | Measure | Today | Passable | Good | Excellent | How and when measured | Epics |
|---|---|---|---|---|---|---|---|
| **OKR-6 — Rules covered** | Line coverage of business-rule code in `src/` | not measured (10 tests) | 70% | 85% | 95% plus a mutation-testing score | CI coverage report on every PR | E01, E02 |
| **OKR-7 — Journeys proven** | Journeys UJ-1, UJ-2, UJ-3, UJ-4 with a passing end-to-end test in CI | 0 of 4 | 3 of 4 | 4 of 4 | 4 of 4 on phone and desktop sizes | CI run on every PR | E08 |
| **OKR-8 — QA sign-off** | Findings from two independent reviews at release: a human senior QA chosen by the owner, and the BMad review agents (`bmad-code-review`, `bmad-review`) | none held | No blocker in either | No blocker or major in either | Both recommend it as a portfolio reference | One session of each before release | E01, E08 |

**Counter-metrics.**
- Alert opt-outs or muted alerts per month — keeps **Alerts arrive (OKR-5)** honest: alerts that arrive but annoy are a failure.
- Full test-suite run time under 5 minutes — keeps **Rules covered (OKR-6)** honest against slow, padded tests.
- Bills checked off but not actually paid: target 0 — keeps **Bills check themselves (OKR-3)** honest.

## Scope and non-goals

Sorted with the owner on 2026-12-07. Release 1 is this PRD; Release 2 gets its own PRD.

**In now (Release 1 — "Use it every day").**
- Quality foundation, then the codebase translated to English with no behavior change.
- Installable home-screen app for both partners, plus the responsive web version, behind protected access.
- Separate views per account: credit card, shared account, savings account.
- A connected account whose money belongs to someone outside the household is hidden everywhere; no view and no report for it.
- Shared household account: everything buildable before the account exists; finished once the owner opens and connects it.
- "How much can I still spend this month" and a one-tap discreet mode.
- Bills-to-pay checklist: fixed bills registered once, the card bill added by itself, each bill checked off by itself when its payment appears on a connected account (the card bill through the card's payment-received entry).
- Email alert to both partners for every transaction.
- Month-end review: what was spent by category, monthly limit per category with a warning at 80%, PDF export, month-end summary email on day 1.
- End-to-end tests and quality reports for the portfolio.

**Later (Release 2 — "Insights and savings").** Comes in once Release 1 has been in daily use for at least one month, so suggestions run on real history.
- AI suggestions on better use of the money.
- Couple settlement: how much each partner moved into the shared account and how much each spent.
- Unusual-spending detection (duplicates, outliers, possible fraud).
- Savings goals tracked from the savings account balance — also waits for that account to exist.
- WhatsApp alerts — comes in when its cost is known and accepted.
- Income-tax helper for the IRPF; categorization rules learned from the owner's corrections.

**Never (unless the owner decides otherwise).**
- FCampos never moves money or pays bills; it only reads.
- No App Store or Play Store release (both charge a fee).
- No features for other households; "commercial later" is a door left open, not work.

**Design rule that keeps that door open (owner, 2026-12-16).** A later launch would be for anyone: one person, a couple or a larger household. So the source code never fixes a bank, an account, a number of members or the data provider:
- Whether money comes from inside or outside the household is decided by comparing the sender's bank, branch and account with the stored data of the household's own accounts (connected accounts owned by a member). No bank, bank code or account is fixed in source code.
- Which account is the shared one, which accounts are hidden and who owns each account are settings or data, not code.
- A household has one or more members; nothing assumes exactly two. Where requirements say "partner" or "either partner", read "any member of the household".
- Pluggy stays behind the Pluggy client (`src/pluggy.js`), so another provider can replace it. Meu Pluggy is used today only because it is free for personal use.
- Named banks (for example C6, Inter, XP) appear in tests, and in documents that describe those tests, as examples only; the data in tests (names, CPFs, amounts) is synthetic.

**What the existing app keeps.**

| Stays as it is | Changes | Added | Must not change |
|---|---|---|---|
| Meu Pluggy sync twice a day; Resumo, Lançamentos, Assinaturas, Parcelas, Ajustes screens | Code identifiers and comments move to English; Casa/Pessoal views become per-account views | Installable app, protected access, bills checklist, alerts, month-end review, PDF, savings and shared account connections | Classification rules (bill payments and own transfers are not spending; refunds reduce spending; yields stay out of income); sync never overwrites user-owned fields; local development on the owner's Mac keeps working |

## Invariants

Every epic inherits these. Each one becomes at least one automated test.

**Money and calculations**
- **INV-1 — Integer cents:** FCampos shall store and compute every amount as integer cents.
- **INV-2 — One rule set:** Every screen, alert, report and export shall classify transactions with the same classification rules.
- **INV-3 — Not spending:** FCampos shall exclude bill payments (fatura) and transfers between two connected accounts from spending and from income.
- **INV-17 — Partner deposits are income:** FCampos shall count money that either partner moves into the shared account from an account outside FCampos as income, whatever the sending CPF.
- **INV-4 — Refunds and yields:** FCampos shall subtract refunds (estorno) from spending and keep yields (rendimentos) out of income.
- **INV-5 — Report adds up:** The month-end report total shall equal the sum of the transactions the report lists.
- **INV-6 — Non-member money stays out:** FCampos shall not show an account hidden because its money belongs to someone outside the household, or any of its transactions, on any screen, total, alert, report or export.
- **INV-7 — Read only:** FCampos shall never move money, pay a bill or write anything at a bank or at Pluggy.

**Categories**
- **INV-8 — Partner's edit wins:** IF a partner changed a transaction's category, assigned person or note, THEN the sync shall keep that change.
- **INV-9 — No silent guess:** IF FCampos cannot classify a transaction with confidence, THEN FCampos shall mark the transaction "to review" instead of choosing a category silently.

**Access**
- **INV-10 — Household only:** FCampos shall serve financial data only to signed-in members of the household.
- **INV-11 — No session, no data:** IF a request has no valid session, THEN FCampos shall return no financial data.

**When something fails**
- **INV-12 — Show the age of the data:** FCampos shall show the time of the last successful sync on every screen that shows amounts.
- **INV-13 — Stale warning:** IF the last successful sync is older than 36 hours, THEN FCampos shall show a stale-data warning and email the owner.
- **INV-14 — Never fake zeros:** IF a bank or Pluggy is unavailable, THEN FCampos shall keep showing the last synced data instead of zeros or an empty screen.
- **INV-15 — No lost alert:** IF an alert email fails, THEN FCampos shall retry it and include the transaction in the next alert.
- **INV-16 — Expiry warning:** IF the Pluggy client secret or a bank consent expires within 15 days, THEN FCampos shall warn the owner in the app and by email.

## Shared nouns and seams

| Noun | What it is | Major states | Record held by |
|---|---|---|---|
| **Household** | The couple: the unit that owns all data and access | active | FCampos (D1) |
| **Member** | A partner who signs in (owner or second partner) | invited → active | FCampos, with the sign-in provider |
| **Connection** | A bank linked through Meu Pluggy (one Pluggy item) | active → expiring → expired or error | Pluggy; FCampos keeps a copy |
| **Account** | A bank account or card inside a connection (shared account, credit card, savings account; a non-member account is hidden) | visible / hidden | Pluggy; FCampos keeps a copy plus the owner's settings |
| **Transaction** | One money movement on an account | pending → posted (a pending one can disappear); classified or to review | Pluggy; FCampos keeps a copy plus the partners' edits |
| **Category** | The label of a transaction ("Delivery", "Transport"…) | — | FCampos |
| **Bill** | A payment due this month (fixed bill or the card bill) | open → paid (automatic or manual) → overdue | FCampos |
| **Alert** | A message to both partners about a transaction or a problem | queued → sent or failed (retried) | FCampos |
| **Category limit** | Monthly spending cap for one category | under → warning (80%) → over | FCampos |
| **Month-end report** | Spending of one month by category, as screen, PDF and email | draft (month open) → closed | FCampos (generated) |
| **Sync run** | One pass that pulls data from Pluggy | running → success or failed | FCampos |

```mermaid
erDiagram
  HOUSEHOLD ||--|{ MEMBER : has
  HOUSEHOLD ||--|{ CONNECTION : owns
  CONNECTION ||--|{ ACCOUNT : contains
  ACCOUNT ||--o{ TRANSACTION : records
  CATEGORY ||--o{ TRANSACTION : labels
  CATEGORY ||--o| CATEGORY_LIMIT : caps
  BILL }o--o| TRANSACTION : "paid by"
  TRANSACTION ||--o{ ALERT : triggers
```

**Seams.**

| System | What crosses | Owner of the other side |
|---|---|---|
| Meu Pluggy / Pluggy API | Connections, accounts, transactions (read only) | Pluggy |
| Email service | Alerts, stale-data and expiry warnings, month-end summary | Free-tier email provider, chosen under **Email service (OQ-3)** |
| Cloudflare | Hosting, database, scheduled sync, protected access | Cloudflare (owner's account) |
| GitHub | Code, pull requests, CI runs, test reports | GitHub (owner's account) |

```mermaid
flowchart LR
  PL[Pluggy API] -- transactions, read only --> FC[FCampos on Cloudflare]
  FC -- alerts and reports --> EM[Email service] --> PH[Both partners]
  PH -- sign in, check bills, edit categories --> FC
  GH[GitHub CI] -- tests every PR --> FC
```

## Journeys

Captured from the owner's telling (2026-12-07).

- **UJ-1 — Morning balance check.** Either partner, before a morning purchase, opens the home-screen icon and sees how much is in the shared account and how much can still be spent this month. Carried by: installable app (E03), accounts and balances (E04).
- **UJ-2 — Paying the bills.** Today an Excel sheet used as a checklist. The couple sees the bills due this month, including the card bill. The owner registers fixed bills once; the card bill enters by itself. The app checks a bill off by itself when its payment appears on a connected account: the card bill when the card records the payment received (it will be paid by Pix from the shared account; today it is paid from an account outside FCampos), other bills when their payment leaves the shared account. Carried by: bills checklist (E05).
- **UJ-3 — Transaction alert.** Both partners get an alert for every transaction in or out; the alert opens the app on that transaction so they can check it. Carried by: alerts (E06), accounts and balances (E04).
- **UJ-4 — Month-end review.** Together they see what was spent and where they can save. Carried by: month-end review (E07).
- **UJ-5 — Saving toward a goal.** Today a receipt plus a spreadsheet row. The couple sets a goal and keeps its money in a separate account (for example at a brokerage) connected through Meu Pluggy; the app follows progress from that account's balance. Release 2 (goals are out of this PRD).

```mermaid
flowchart LR
  P[Meu Pluggy sync<br/>every 24 h] --> A[New transaction]
  A --> AL[Alert to both partners<br/>UJ-3]
  AL --> T[App opens on the transaction]
  A --> B[Balance and spend-left<br/>UJ-1]
  A --> BL[Bill matched to checklist<br/>UJ-2]
  A --> M[Month-end review<br/>UJ-4]
  M --> G[Goal progress<br/>UJ-5]
```

## Capabilities Matrix

| ID | Capability | Owning Epics | OKRs Moved |
|---|---|---|---|
| **CAP-1** | **Bank sync and connection health** — pull shared account, credit card and savings account data; warn on stale data and expiring access | E04, E06 | OKR-4, OKR-5 |
| **CAP-2** | **Classification** — one rule set for spending, income, bills, refunds, yields; "to review" when unsure | E01, E02, E04 | OKR-4, OKR-6 |
| **CAP-3** | **Accounts and balances** — per-account views, spend-left, discreet mode, non-member account hidden | E04 | OKR-2, OKR-4 |
| **CAP-4** | **Household access** — installable home-screen app and responsive web for signed-in members only | E03 | OKR-2 |
| **CAP-5** | **Bills checklist** — fixed and card bills, checked off automatically | E05 | OKR-1, OKR-3 |
| **CAP-6** | **Alerts** — every transaction and every problem, by email, to both partners | E06 | OKR-5 |
| **CAP-7** | **Month-end review** — spending by category, category limits, PDF, day-1 summary email | E07 | OKR-1, OKR-4 |
| **CAP-8** | **Automated quality** — unit and API tests, coverage, CI on every PR | E01, E02 | OKR-6, OKR-8 |
| **CAP-9** | **Journey proof and QA reports** — end-to-end tests of UJ-1 to UJ-4, published quality reports | E08 | OKR-7, OKR-8 |

## Epic map

Agreed by the owner on 2026-12-07.

### E01: Quality foundation
- Owns CAP-8, CAP-2 (tests for the current rules).
- Delivers a test strategy, unit and API test suites, coverage and CI on GitHub for the code as it is today.
- Done when: every PR runs the suite in CI and coverage of business rules reaches the Passable band.
- Moves OKR-6, OKR-8. Needs nothing.

### E02: English codebase
- Owns CAP-8, CAP-2 (same rules, English names).
- Delivers identifiers and comments in English with no behavior change.
- Done when: the E01 suite passes unchanged in meaning after the rename.
- Moves OKR-6, OKR-8. Needs E01.

### E03: Installable app and protected access
- Owns CAP-4.
- Delivers FCampos online, installable as a home-screen icon on both phones, open only to the two signed-in members.
- Done when: the second partner installs the app on their phone and signs in; a request without a session gets no data.
- Moves OKR-2. Needs E01.

Saved for this epic:
- Record who opens the app and when, per member: **Both partners use it (OKR-2)** is read from that log.

### E04: Accounts and balances
- Owns CAP-1, CAP-2, CAP-3.
- Delivers per-account views (shared account, credit card, savings account), spend-left, discreet mode, the hidden non-member account, "to review" marking, sync-age and stale warnings in the app.
- Done when: the morning balance check (UJ-1) works on a phone.
- Moves OKR-2, OKR-4. Needs E03 for phone use; the shared account part finishes when the account exists.

Saved for this epic:
- Money flow from the owner (2026-12-07): each partner receives income in an account outside FCampos and sends money to the shared account; the shared account pays the card bill by Pix.
- A Pix from the shared account to the card issuer that pays the card bill must count as a bill payment, not as spending — otherwise the month counts the card purchases twice. Match it with the card's payment-received entry.
- Partner deposits from accounts outside FCampos count as income (**Partner deposits are income (INV-17)**), even when Pluggy tags them "same person transfer".

### E05: Bills checklist
- Owns CAP-5.
- Delivers this month's bills, fixed ones registered once and the card bill added by itself, checked off automatically.
- Done when: a month of bills is handled with no spreadsheet (UJ-2).
- Moves OKR-1, OKR-3. Needs E04.

Saved for this epic:
- The card bill can be checked off from either side: the Pix from the shared account to the card issuer or the card's payment-received entry.

### E06: Alerts
- Owns CAP-6, CAP-1 (problem warnings by email).
- Delivers an email to both partners for every transaction, plus stale-data and expiry warnings, with retry.
- Done when: a new transaction produces an email that opens the app on it (UJ-3).
- Moves OKR-5. Needs E03, E04.

### E07: Month-end review
- Owns CAP-7.
- Delivers spending by category, monthly category limits with the 80% warning, PDF export and the day-1 summary email.
- Done when: the couple runs one month-end review from the app and the PDF (UJ-4).
- Moves OKR-1, OKR-4. Needs E04, E06 (email).

### E08: End-to-end tests and QA reports
- Owns CAP-9.
- Delivers end-to-end tests of UJ-1 to UJ-4 on phone and desktop sizes, and published quality reports for the portfolio.
- Done when: all four journeys pass in CI and both QA reviews are held.
- Moves OKR-7, OKR-8. Needs E03–E07 (grows with them).

**First epic: E01 — Quality foundation.** Every other epic changes code that has only 10 tests today; E01 is the safety net, and it is the core of the QA portfolio.

## Deferred decisions and risks

| ID | Decision or question | Settled by | Needed by |
|---|---|---|---|
| **OQ-1 — App technology** | How the home-screen app is built (installable web app, or a wrapper for later store release) | Winston (architect) | Before E03 |
| **OQ-2 — Sign-in** | How the two members sign in (Cloudflare Access, a login of FCampos's own, or other) | Winston | Before E03 |
| **OQ-3 — Email service** | Which provider sends alerts and reports, within a free tier | Winston | Before E06 |
| **OQ-4 — Test stack** | Unit runner, end-to-end tool, coverage and mutation tools, CI layout | Winston with E01 | Start of E01 |
| **OQ-5 — Translation depth** | Whether E02 also renames database columns and API routes (needs a migration) or only code and comments. **Settled by the owner on 2026-12-29:** everything moves to English, including the database, API routes, commands, screen addresses and README; screen text and category names stay in Portuguese | E02 | Settled |
| **OQ-6 — Bill-payment match** | The rule that pairs a Pix from the shared account to the card issuer with the card's payment-received entry (amount, date window) | E04 | When the shared account exists |
| **OQ-7 — "To review" threshold** | When a category counts as unsure | E04 | During E04 |
| **OQ-8 — Shared account date** | When the owner opens the shared account and invites the second partner | Owner | Before E04 finishes |
| **OQ-9 — Senior QA reviewer** | Who the human reviewer is and when the session happens | Owner | Before release |
| **OQ-10 — Commercial path** | Pluggy paid plan or another provider, LGPD (Brazil's data-protection law) and multi-household design for households of any size (the design rule under Scope and non-goals already applies) | Owner | Before any commercial work (not this PRD) |

**Risks to the whole.**

| Risk | What is being done |
|---|---|
| The shared account does not work on Meu Pluggy | Owner tests the connection as soon as the account opens; E04 builds everything else first so the rest of Release 1 does not wait |
| Pluggy changes the free personal plan (a "15-day trial" banner was seen) | Owner asks Pluggy support (draft email awaits their approval); FCampos stays read-only so a switch of data source touches only the sync |
| Partners expect instant alerts, but data arrives up to 24 h late | Every screen shows the data's age (INV-12); alerts state when the transaction happened |
| The public repository leaks real financial data or secrets | Synthetic test data only; secret scanning in CI from E01; agent read-guard on `.env` and `data/` |
| The Pluggy client secret expires every 180 days and stops the sync | Expiry warning 15 days before (INV-16) |

## Changelog

- 1.6.2 (2027-01-01): Personal details of the household replaced with neutral wording, at the owner's request; no requirement changed. INV-6 is now "Non-member money stays out".
- 1.6.1 (2026-12-29): OQ-5 settled by the owner — E02 renames the database and the API too, not only code and comments; screen text and category names stay in Portuguese.
- 1.6.0 (2026-12-16): Owner's design rule added under Scope and non-goals — no bank, account, member count or data provider fixed in source code, so a later launch can serve any household of one or more people; inside or outside the household is decided by matching the sender against the household's own accounts; "partner" in requirements means any member. OQ-10 widened to match.
- 1.5.1 (2026-12-08): INV-8 and INV-17 wording clarified after the PR #2 ticket review — INV-8 is "Partner's edit wins" (category, assigned person or note); INV-17 covers either partner's outside account, whatever the sending CPF.
