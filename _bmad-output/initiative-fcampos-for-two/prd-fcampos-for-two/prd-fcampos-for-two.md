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
<!-- open -->

## Capabilities Matrix
<!-- open -->

## Epic map
<!-- open -->

## Deferred decisions and risks
<!-- open -->
