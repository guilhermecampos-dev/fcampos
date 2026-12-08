---
title: "FCampos for Two"
template: prd
version: 1.5.0
status: draft
created: "2026-12-07"
updated: "2026-12-07"
sources: [AGENTS.md, README.md, src/, public/]
---

# FCampos for Two

## Table of Contents
<!-- open -->

## Problem and users

Readers: the owner, the AI agents that build each epic, and portfolio reviewers. Builds on the working local app described in [AGENTS.md](../../../AGENTS.md) and [README.md](../../../README.md).

**Problem.** FCampos already syncs the owner's bank data through Meu Pluggy (a free personal Open Finance API) and shows spending, subscriptions and installments — but only on the owner's Mac. The couple cannot follow their shared money together on their phones, and the code has no proof of quality that a portfolio reviewer could trust.

**What this is.** The step from a local web prototype to an app installed on both partners' phones as a home-screen icon (no App Store or Play Store release: both charge a fee), backed by a quality foundation, while a responsive web version stays available. The base must not block a commercial product later. [ASSUMPTION: "commercial later" means the architecture leaves room for it; no commercial feature is built now.]

**Users.**
- **Guilherme (owner):** holds every account in his CPF (Brazilian individual taxpayer id); connects the banks, tunes categories, and wants a portfolio-grade project.
- **His wife:** follows the couple's money from her own phone and sees every account the owner sees.
- **Non-users:** other households, until a commercial decision is made.

## OKRs
<!-- open -->

## Scope and non-goals
<!-- open -->

Candidates from the owner's brain dump (2026-12-07), not yet sorted into now / later / never:

- Summary (Resumo) and an income-vs-spending dashboard.
- Separate views per account: Mercado Pago credit card; Mercado Pago checking account; C6 account (the owner's real cash flow). The owner's real spending comes from the Mercado Pago credit card and the C6 account only.
- Mercado Pago checking account excluded from all overall totals: the money moved there belongs to the owner's mother.
- Bills-to-pay checklist.
- Alerts on incoming or outgoing transactions by WhatsApp or email.
- Dashboard with charts and tables exportable for macOS and Windows.
- AI suggestions on better use of the money.
- Savings plan toward goals.
- Exports as PDF (enough for Excel and Numbers users on macOS and Windows).
- "How much can I still spend this month": C6 balance projected to month end, minus known installments and subscriptions.
- Mercado Pago bill tracking: open bill, closing date, due date (feeds the bills-to-pay checklist).
- Monthly limit per category, with a warning at 80%.
- Couple settlement: how much each partner moved into the C6 account and how much each spent.
- Categorization rules learned from the owner's corrections.
- Automatic month-end summary by email on day 1.
- Unusual-spending detection: duplicate charges, amounts far above normal, possible fraud.
- Discreet mode: hide all amounts with one tap.
- Accountability report for the owner's mother: what came in and went out of the Mercado Pago checking account.
- Income-tax helper: yearly list of deductible expenses (health, education) for the IRPF (Brazilian personal income-tax return).

## Invariants
<!-- open -->

## Shared nouns and seams
<!-- open -->

## Journeys

Captured from the owner's telling (2026-12-07). Epics are provisional (see Epic map).

- **UJ-1 — Morning balance check.** Either partner, before ordering the morning Uber, opens the home-screen icon and sees how much is in the C6 account and how much can still be spent this month. Carried by: installable app (E03), accounts and balances (E04).
- **UJ-2 — Paying the bills.** Today an Excel sheet used as a checklist. The couple sees the bills due this month, including the Mercado Pago bill. The owner registers fixed bills once; the Mercado Pago bill enters by itself. The app checks a bill off by itself when its payment appears in the C6 account. Carried by: bills checklist (E05).
- **UJ-3 — Transaction alert.** Both partners get an alert for every transaction in or out; the alert opens the app on that transaction so they can check it. Carried by: alerts (E06), accounts and balances (E04).
- **UJ-4 — Month-end review.** Together they see what was spent and where they can save. Carried by: month review and savings (E07).
- **UJ-5 — Saving toward a goal.** Today a receipt plus a spreadsheet row. The couple sets a goal and keeps its money in a separate account (for example at XP, a Brazilian brokerage) connected through Meu Pluggy; the app follows progress from that account's balance. Carried by: goals (E08), accounts and balances (E04).
- **UJ-6 — Mother asks.** When his mother asks, the owner shows what moved in the Mercado Pago checking account. Carried by: accounts and balances (E04).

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
<!-- open -->

## Epic map
<!-- open -->

## Deferred decisions and risks
<!-- open -->
