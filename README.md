# FCampos

A finance app for a couple, with data arriving automatically from the banks through **Meu Pluggy** (Open Finance), with no manual entry.

## Current design

| Source | Holder | In the app |
|---|---|---|
| Shared account (debit + Pix from both) | Account holder | **Casa** (household) view |
| Credit card (streaming and subscriptions) | Account holder | **Assinaturas** (subscriptions) view |
| Each partner's own account | Each partner | Outside the app; only the transfer to the shared account shows up, as income |

Every connected account is under the holder's CPF (Brazilian taxpayer ID) → free personal use of Meu Pluggy (up to 5 connections, refreshed every 24 h).

Still open:
- Confirm with the bank whether the guest on the shared account can have their own debit card.
- Test whether the API shows **who** made each Pix/purchase on the shared account.
- Test whether the shared account's bank works with Meu Pluggy (once the account exists).
- The card bill paid from the shared account must not be counted twice.

## Stage 2: app foundation (backend)

Cloudflare Worker + D1 database (SQLite). It runs entirely on your Mac; publishing to Cloudflare comes later.

```
src/pluggy.js       Pluggy API client (read-only)
src/sync.js         Pluggy -> database: accounts and transactions, twice a day
src/classificar.js  rules: spending, income, bill, yield, transfer, installments, category in Portuguese
src/assinaturas.js  detector of subscriptions and new charges
src/index.js        JSON API + schedule
migrations/         database structure
test/               tests of the rules (npm test)
```

### Run locally

```bash
npm install
```

```bash
grep -E '^PLUGGY_' .env > .dev.vars
```

```bash
npm run db:migrate
```

```bash
npm run dev
```

With the server running, in another terminal:

```bash
npm run sync
```

The first sync of each account fetches 1 year; the following ones re-read only the last 45 days. Fields you edit (person, category, note, nickname, view) are never overwritten.

Open **http://localhost:8787** in the browser. Screens (HTML/CSS/JS with no build step, in `public/`; the interface is in Portuguese):

- **Resumo** (summary): the month's spending (compared with the previous month), income, balance, yields, where the money went, subscriptions, by person and by account.
- **Lançamentos** (transactions): by day, with filters (spending, income, bills, between accounts, yields) and search. Tap a transaction to say whose it is, change its category or add a note.
- **Assinaturas** (subscriptions): total per month and per year, next charge, price change warning, "apareceu agora" (just appeared) and the "não é assinatura" (not a subscription) button.
- **Parcelas** (installments): how much is already committed in each future bill and by purchase.
- **Ajustes** (settings): connection to the banks, sync now, nickname and view (Casa/Pessoal, household/personal) of each account, owner of each card.

At the top: month and view (Tudo / Casa / Pessoal: all / household / personal). Works on a computer and on a phone.

### API (http://localhost:8787)

| Route | What it does |
|---|---|
| `GET /api/resumo?mes=2026-11&visao=casa` | Income, spending, month balance, yields, by category/person/account |
| `GET /api/transacoes?mes=2026-11` | Transactions (filters: `conta`, `natureza`, `visao`, `futuras=1`, `incluir_rendimentos=1`) |
| `GET /api/assinaturas` | Recurring subscriptions, monthly total, next charge, price change, possible new ones |
| `GET /api/parcelas` | Future installments by bill and by purchase |
| `GET /api/contas` · `GET /api/status` | Accounts and balances; state of the connection and of the last sync |
| `POST /api/sincronizar` | Syncs now |
| `PATCH /api/transacoes/:id` | `{pessoa, categoria_manual, observacao}` |
| `PATCH /api/contas/:id` | `{apelido, visao: "casa" \| "pessoal"}` |
| `PUT /api/cartoes/:final` | `{pessoa, apelido}`: says whose each card is (last 4 digits) |
| `GET /api/cartoes` · `GET /api/categorias` | Cards found in the purchases; categories in use |
| `POST /api/assinaturas/ignorar` · `/restaurar` | `{servico}`: marks/unmarks "não é assinatura" (not a subscription) |

### Classification rules

- A **bill payment** (on the account and on the card) and a **transfer between own accounts** count as neither spending nor income.
- **Yields** are kept separate from income.
- A **refund** reduces spending.
- A purchase in installments counts in the month of each installment; the future ones appear in `/api/parcelas`.

### Security

Without `API_TOKEN`, the API only answers on `localhost`. **Do not publish** before setting `API_TOKEN` (or protecting it with Cloudflare Access): this is financial data.

## Stage 1: try out Meu Pluggy

The goal is to see what the API really delivers before building the app.

### What you do (once)

1. Create your account at **https://meu.pluggy.ai** and connect your **card** (and a checking account, if you want to compare it with an account statement). Each bank asks for authorization in its own app.
2. Sign in at **https://dashboard.pluggy.ai** with the same account.
3. In **Customização → Conectores** (Customization → Connectors), look for `MeuPluggy` and confirm that it is active (tab *Conectores Diretos* (Direct Connectors), group *Pessoal* (Personal)).
4. In **Aplicações → your application → Demo** (Aplicações: Applications), click **Conectar Conta** (Connect Account), choose **MeuPluggy** (not the bank, not Sandbox) and sign in with your Meu Pluggy account.
5. Still on the Demo page, in **Itens Conectados** (Connected Items), click each item and copy its **id**. Each bank becomes an item.
6. On the application page, copy the **CLIENT_ID** and generate a **CLIENT_SECRET** (shown only once; valid for 180 days).
7. Copy `.env.example` to `.env` and fill in the three fields:

```bash
cp .env.example .env
```

`.env` is in `.gitignore`. Do not paste the key into the chat.

### Run the tryout

It needs Node 20.12 or newer. There are no dependencies to install.

```bash
npm run try-pluggy
```

To also see the last 20 transactions of each account:

```bash
npm run try-pluggy:details
```

The tryout only reads data, and its output is in Portuguese. It shows, per account: how many transactions came, whether they come with a category, the name of the Pix payer/receiver, the card's last digits, operation types and possible recurring subscriptions. The raw data stays in `data/` (outside git) for analysis.

### Result of the first tryout (2026-12-07, one bank, 90 days)

It worked on the free path. One MeuPluggy item brought 2 accounts (checking account + card). The consent is valid for 1 year.

- **Pluggy's category came in 100%** of the transactions, even on the free plan (in English: "Food delivery", "Digital services", "Same person transfer"…). It can be translated/mapped.
- **Card:** each purchase carries the **card's last digits** (physical and virtual cards appear separately) and **installments** (`parcela 3/5`, installment 3 of 5), including the **future installments** already posted with a date. This makes it possible to separate purchases by card (e.g. an additional card) and to project bills.
- **Pix:** the receiver's name comes in ~18% (companies); the payer never came. For Pix between people, the name is only in the **description** ("Pix enviado Fulano", Pix sent to So-and-so).
- **Noise:** the checking account has dozens of `RESGATE_APLIC_FINANCEIRA` (investment redemption) and daily "Rendimentos" (yields), because the balance earns yields automatically. The app needs to hide/group these.
- **Double bill:** the payment appears on the account ("Pagamento de fatura", bill payment) and on the card ("Pagamento recebido", payment received). It must not count as spending.
- **Sign of the amounts:** on the account, an outflow is negative; on the card, a purchase is positive and a payment is negative.
- The script's **subscription detector** still mistakes installments for subscriptions and is confused by name variations (e.g. `MERCADOLIVRE*MERC`). The app's version should use `totalInstallments` to separate installments.

Source: [Meu Pluggy personal use guide](https://docs.pluggy.ai/pt/docs/guides/meu-pluggy-personal-use) (in Portuguese).
