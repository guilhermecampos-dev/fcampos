# E02 naming map

The agreed names for data, addresses, commands, files and main functions. Story numbers say which story applies each group. Any name not listed here is the builder's choice, in English.

## What stays in Portuguese

- Text a person reads: screens, messages the screens show, and terminal output of `try-pluggy`. API error messages stay Portuguese sentences, but the field names and values inside them follow the new names (`Envie service.`), in story 4.
- The view name on the Summary subtitle ("visão casa", "visão pessoal"). Today the screen prints the stored value, so story 4 needs a label for each view.
- Category names (`Mercado`, `Sem categoria`), stored or shown, and the `Sem dono` label. They are screen text.
- Anything a partner typed: person, category, note, nickname.
- Pluggy's own codes (`PAGAMENTO_FATURA`, `ESTORNO`, `RESGATE_APLIC_FINANCEIRA`, `APLICACAO_FINANCEIRA`) and the patterns that match bank descriptions in Portuguese.
- `migrations/0001_inicial.sql` and `migrations/0002_assinaturas_ignoradas.sql`, name and content. D1 records applied migrations by file name, so a renamed file would run again.
- Closed records: the E01 epic, stories, plans and retrospective, and the plan of action A4. They describe the code of their time. Notes in open epics, E04 included, move to the new names. The E02 tickets and this map cite both.
- Synthetic data in tests, where it imitates bank descriptions or names.

## Commands and files (story 1)

| Today | New |
| --- | --- |
| `npm run db:migrar` | `npm run db:migrate` |
| `npm run sincronizar` | `npm run sync` |
| `npm run testar-pluggy` | `npm run try-pluggy` |
| `npm run testar-pluggy:detalhes`, `--detalhes` | `npm run try-pluggy:details`, `--details` |
| `scripts/cobertura.mjs`, `ESCOPO`, `PISO` | `scripts/coverage.mjs`, `SCOPE`, `FLOOR` |
| `scripts/guarda-arquivos-privados.mjs`, `--testes` | `scripts/guard-private-files.mjs`, `--tests` |
| `scripts/varrer-segredos.mjs` | `scripts/scan-secrets.mjs` |
| `scripts/testar-pluggy.mjs` | `scripts/try-pluggy.mjs` |
| `test/cobertura.test.js` | `test/coverage.test.js` |
| `test/guarda-arquivos-privados.test.js` | `test/guard-private-files.test.js` |
| `test/varrer-segredos.test.js` | `test/scan-secrets.test.js` |
| `test/ajuda-git.js` | `test/helper-git.js` |
| `PLUGGY_DIAS` (optional, `.env` and `.env.example`) | `PLUGGY_DAYS` |
| CI job `testes` | `tests` |

`npm test`, `npm run test:coverage` and `npm run dev` keep their names.

## Server files, functions and settings (story 2)

| Today | New |
| --- | --- |
| `src/classificar.js` | `src/classify.js` |
| `src/assinaturas.js` | `src/subscriptions.js` |
| `src/sync.js`, `src/pluggy.js`, `src/index.js` | unchanged |
| `test/classificar.test.js`, `test/regras-dinheiro.test.js` | `test/classify.test.js`, `test/money-rules.test.js` |
| `test/ajuda-d1.js`, `test/ajuda-pluggy.js` | `test/helper-d1.js`, `test/helper-pluggy.js` |
| `classificar`, `natureza`, `contraparte` | `classify`, `kindOf`, `counterpartyOf` |
| `paraCentavos`, `dataLocal`, `categoriaEmPortugues` | `toCents`, `localDate`, `categoryInPortuguese` |
| `sincronizar`, `detectarAssinaturas`, `chaveServico` | `sync`, `detectSubscriptions`, `serviceKey` |
| `ErroPluggy`, `detalhe` | `PluggyError`, `detail` (the `bruto` field inside it waits for story 4) |
| Pluggy client methods `autenticar`, `contas`, `transacoes` | `authenticate`, `accounts`, `transactions` |
| Options `agora`, `hoje` | `now`, `today` |
| `criarD1`, `instantaneo`, `pluggyFalso`, `somenteLeitura` | `createD1`, `snapshot`, `fakePluggy`, `assertReadOnly` |
| `DIAS_PRIMEIRA_CARGA`, `DIAS_RELEITURA` (`wrangler.toml`) | `FIRST_SYNC_DAYS`, `RESYNC_DAYS` |

## Addresses and parameters (story 3)

| Today | New |
| --- | --- |
| `/api/saude` | `/api/health` |
| `/api/sincronizar` | `/api/sync` |
| `/api/status` | unchanged |
| `/api/contas`, `/api/contas/:id` | `/api/accounts`, `/api/accounts/:id` |
| `/api/resumo` | `/api/summary` |
| `/api/transacoes`, `/api/transacoes/:id` | `/api/transactions`, `/api/transactions/:id` |
| `/api/assinaturas`, `/ignorar`, `/restaurar` | `/api/subscriptions`, `/ignore`, `/restore` |
| `/api/parcelas` | `/api/installments` |
| `/api/cartoes`, `/api/cartoes/:final` | `/api/cards`, `/api/cards/:lastFour` |
| `/api/categorias` | `/api/categories` |
| Parameters `mes`, `visao`, `conta`, `natureza` | `month`, `view`, `account`, `kind` |
| Parameters `limite`, `futuras`, `incluir_rendimentos` | `limit`, `future`, `include_yields` |
| `#/resumo`, `#/lancamentos`, `#/assinaturas` | `#/summary`, `#/transactions`, `#/subscriptions` |
| `#/parcelas`, `#/ajustes` | `#/installments`, `#/settings` |
| `public/estilo.css` | `public/style.css` |

Story 3 renames the parameters; their values (`casa`, `gasto`) change in story 4, with the stored values.

## Tables and columns (story 4)

| Table today | New | Columns, today → new (others unchanged) |
| --- | --- | --- |
| `itens` | `items` | `conector` → `connector`, `status_execucao` → `execution_status`, `erro` → `error`, `atualizado_banco` → `bank_updated_at`, `consentimento_ate` → `consent_expires_at`, `sincronizado_em` → `synced_at` |
| `contas` | `accounts` | `tipo` → `type`, `subtipo` → `subtype`, `nome` → `name`, `numero` → `number`, `saldo_centavos` → `balance_cents`, `limite_centavos` → `credit_limit_cents`, `limite_disponivel_centavos` → `available_limit_cents`, `vencimento_fatura` → `bill_due_date`, `apelido` → `nickname`, `visao` → `view`, `atualizado_em` → `updated_at` |
| `transacoes` | `transactions` | `conta_id` → `account_id`, `data` → `date`, `data_hora` → `date_time`, `descricao` → `description`, `valor_centavos` → `amount_cents`, `natureza` → `kind`, `categoria` → `category`, `categoria_pluggy` → `pluggy_category`, `categoria_pluggy_id` → `pluggy_category_id`, `operacao` → `operation`, `contraparte` → `counterparty`, `cartao_final` → `card_last_four`, `parcela_numero` → `installment_number`, `parcela_total` → `installment_total`, `fatura_mes` → `bill_month`, `compra_data` → `purchase_date`, `pessoa` → `person`, `categoria_manual` → `manual_category`, `observacao` → `note`, `bruto` → `raw`, `criado_em` → `created_at`, `atualizado_em` → `updated_at` |
| `cartoes` | `cards` | `final` → `last_four`, `pessoa` → `person`, `apelido` → `nickname` |
| `sincronizacoes` | `syncs` | `inicio` → `started_at`, `fim` → `finished_at`, `resumo` → `summary`, `erro` → `error` |
| `assinaturas_ignoradas` | `ignored_subscriptions` | `servico` → `service`, `criado_em` → `created_at` |

The three `idx_transacoes_*` indexes become `idx_transactions_date`, `idx_transactions_account_date` and `idx_transactions_kind`.

User-owned columns, which a sync never overwrites: `person`, `manual_category`, `note`, `nickname`, `view`.

## Stored values (story 4)

| Column | Today → new |
| --- | --- |
| `kind` | `gasto` → `expense`, `receita` → `income`, `rendimento` → `yield`, `estorno` → `refund`, `transferencia_interna` → `internal_transfer`, `pagamento_fatura` → `bill_payment` |
| `view` | `casa` → `household`, `pessoal` → `personal` (also the default for a new account) |

Style classes built from `kind` in `public/` follow the new values. Past rows of `syncs.summary` hold JSON text with the old field names; nothing reads those fields, so the text stays as written.

## JSON fields (story 4)

A field that carries a column has the column's new name. The other fields:

| Answer | Today → new |
| --- | --- |
| Every error | `erro` → `error` |
| Status | `itens` → `items`, `ultima_sincronizacao` → `last_sync` |
| Summary | `mes` → `month`, `mes_anterior` → `previous_month`, `gastos_mes_anterior_centavos` → `previous_month_spending_cents`, `visao` → `view` (`todas` → `all`), `entradas_centavos` → `income_cents`, `gastos_centavos` → `spending_cents`, `saldo_do_mes_centavos` → `month_balance_cents`, `rendimentos_centavos` → `yields_cents`, `qtd_gastos` → `expense_count`, `qtd_pendentes` → `pending_count`, `por_categoria` → `by_category`, `por_pessoa` → `by_person`, `por_conta` → `by_account`, `observacao` → `note` |
| Lists | `qtd` → `count`, `conta` → `account`, `conta_tipo` → `account_type` |
| Subscriptions | `assinaturas` → `subscriptions`, `possiveis_novas` → `possible_new`, `total_mensal_centavos` → `monthly_total_cents`, `ignoradas` → `ignored`, `valor_anterior_centavos` → `previous_amount_cents`, `mudou_valor` → `amount_changed`, `meses` → `months`, `ultima_cobranca` → `last_charge`, `proxima_prevista` → `next_expected` |
| Cards | `ultima_compra` → `last_purchase` |
| Installments | `por_fatura` → `by_bill`, `compras` → `purchases`, `proxima_parcela` → `next_installment`, `valor_parcela` → `installment_amount`, `restantes` → `remaining`, `total_restante` → `remaining_total`, `ultima_fatura` → `last_bill_month` |
| Sync | `transacoes` → `transactions`, `removidasPendentes` → `removed_pending`, `contas` → `accounts`, `aviso` → `warning`, `tipo` → `type`, `desde` → `since` |

The `bruto` field inside a Pluggy error detail becomes `raw`. The sync stores that detail in `syncs.error` and returns it, so it is data and changes here, not in story 2.

In the browser, the saved preference `fcampos.visao` becomes `fcampos.view`; `fcampos.token` is unchanged. Key and values change together, in this story.
