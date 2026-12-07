# FCampos

App de finanças do casal, com dados chegando automaticamente dos bancos via **Meu Pluggy** (Open Finance), sem lançamento manual.

## Desenho atual

| Origem | Titular | No app |
|---|---|---|
| C6, conta compartilhada (débito + Pix dos dois) | Guilherme | Visão **Casa** |
| Cartão de crédito Mercado Pago (streams e assinaturas) | Guilherme | Visão **Assinaturas** |
| Inter (ele) e BRB (ela) | cada um | Fora do app; só a transferência para o C6 aparece como entrada |

Tudo no CPF do titular → uso pessoal gratuito do Meu Pluggy (até 5 conexões, atualização a cada 24 h).

Em aberto:
- Confirmar com o C6 se a convidada da conta compartilhada pode ter cartão de débito próprio.
- Testar se a API mostra **quem** fez cada Pix/compra na conta compartilhada.
- Testar se o C6 funciona no Meu Pluggy (depois que a conta existir).
- A fatura do Mercado Pago paga pelo C6 não pode ser contada duas vezes.

## Etapa 2: base do app (backend)

Cloudflare Worker + banco D1 (SQLite). Roda inteiro no seu Mac; publicar na Cloudflare fica para depois.

```
src/pluggy.js       cliente da API da Pluggy (só leitura)
src/sync.js         Pluggy -> banco: contas e transações, 2x por dia
src/classificar.js  regras: gasto, receita, fatura, rendimento, transferência, parcelas, categoria em PT
src/assinaturas.js  detector de assinaturas e cobranças novas
src/index.js        API JSON + agendamento
migrations/         estrutura do banco
test/               testes das regras (npm test)
```

### Rodar localmente

```bash
npm install
```

```bash
grep -E '^PLUGGY_' .env > .dev.vars
```

```bash
npm run db:migrar
```

```bash
npm run dev
```

Com o servidor rodando, em outro terminal:

```bash
npm run sincronizar
```

A primeira sincronização de cada conta busca 1 ano; as seguintes releem só os últimos 45 dias. Campos que você editar (pessoa, categoria, observação, apelido, visão) nunca são sobrescritos.

Abra **http://localhost:8787** no navegador. Telas (HTML/CSS/JS sem build, em `public/`):

- **Resumo:** gastos do mês (com comparação ao mês anterior), entradas, saldo, rendimentos, para onde foi o dinheiro, assinaturas, por pessoa e por conta.
- **Lançamentos:** por dia, com filtros (gastos, entradas, faturas, entre contas, rendimentos) e busca. Toque num lançamento para dizer de quem é, trocar a categoria ou anotar.
- **Assinaturas:** total por mês e por ano, próxima cobrança, aviso de mudança de preço, "apareceu agora" e botão "não é assinatura".
- **Parcelas:** quanto já está comprometido em cada fatura futura e por compra.
- **Ajustes:** conexão com os bancos, sincronizar agora, apelido e visão (Casa/Pessoal) de cada conta, dono de cada cartão.

No topo: mês e visão (Tudo / Casa / Pessoal). Funciona no computador e no celular.

### API (http://localhost:8787)

| Rota | O que faz |
|---|---|
| `GET /api/resumo?mes=2026-11&visao=casa` | Entradas, gastos, saldo do mês, rendimentos, por categoria/pessoa/conta |
| `GET /api/transacoes?mes=2026-11` | Lançamentos (filtros: `conta`, `natureza`, `visao`, `futuras=1`, `incluir_rendimentos=1`) |
| `GET /api/assinaturas` | Assinaturas recorrentes, total mensal, próxima cobrança, mudança de preço, possíveis novas |
| `GET /api/parcelas` | Parcelas futuras por fatura e por compra |
| `GET /api/contas` · `GET /api/status` | Contas e saldos; estado da conexão e da última sincronização |
| `POST /api/sincronizar` | Sincroniza agora |
| `PATCH /api/transacoes/:id` | `{pessoa, categoria_manual, observacao}` |
| `PATCH /api/contas/:id` | `{apelido, visao: "casa" \| "pessoal"}` |
| `PUT /api/cartoes/:final` | `{pessoa, apelido}`: diz de quem é cada cartão (final de 4 dígitos) |
| `GET /api/cartoes` · `GET /api/categorias` | Cartões encontrados nas compras; categorias usadas |
| `POST /api/assinaturas/ignorar` · `/restaurar` | `{servico}`: marca/desmarca "não é assinatura" |

### Regras de classificação

- **Pagamento de fatura** (na conta e no cartão) e **transferência entre contas próprias** não contam como gasto nem receita.
- **Rendimentos** ficam separados das entradas.
- **Estorno** abate dos gastos.
- Compra parcelada entra no mês de cada parcela; as futuras aparecem em `/api/parcelas`.

### Segurança

Sem `API_TOKEN`, a API só responde em `localhost`. **Não publicar** sem antes definir `API_TOKEN` (ou proteger com Cloudflare Access): são dados financeiros.

## Etapa 1: testar o Meu Pluggy

O objetivo é ver o que a API realmente entrega antes de construir o app.

### O que você faz (uma vez)

1. Crie sua conta em **https://meu.pluggy.ai** e conecte o **cartão Mercado Pago** (e o Inter, se quiser comparar com um extrato de conta). Cada banco pede autorização no app dele.
2. Entre em **https://dashboard.pluggy.ai** com a mesma conta.
3. Em **Customização → Conectores**, procure `MeuPluggy` e confirme que está ativo (aba *Conectores Diretos*, grupo *Pessoal*).
4. Em **Aplicações → sua aplicação → Demo**, clique em **Conectar Conta**, escolha **MeuPluggy** (não o banco, não Sandbox) e entre com sua conta do Meu Pluggy.
5. Ainda na página Demo, em **Itens Conectados**, clique em cada item e copie o **id**. Cada banco vira um item.
6. Na página da aplicação, copie o **CLIENT_ID** e gere um **CLIENT_SECRET** (aparece uma vez só; vale 180 dias).
7. Copie `.env.example` para `.env` e preencha os três campos:

```bash
cp .env.example .env
```

O `.env` está no `.gitignore`. Não cole a chave no chat.

### Rodar o teste

Precisa de Node 20.12 ou mais novo. Não há dependências para instalar.

```bash
npm run testar-pluggy
```

Para ver também as últimas 20 transações de cada conta:

```bash
npm run testar-pluggy:detalhes
```

O teste só lê dados. Ele mostra, por conta: quantas transações vieram, se vêm com categoria, nome do pagador/recebedor do Pix, final do cartão, tipos de operação e possíveis assinaturas recorrentes. Os dados brutos ficam em `data/` (fora do git) para análise.

### Resultado do primeiro teste (07/12/2026, Mercado Pago, 90 dias)

Funcionou no caminho gratuito. Um item MeuPluggy trouxe 2 contas (conta corrente + cartão). Consentimento vale 1 ano.

- **Categoria da Pluggy veio em 100%** das transações, mesmo no gratuito (em inglês: "Food delivery", "Digital services", "Same person transfer"…). Dá para traduzir/mapear.
- **Cartão:** cada compra traz o **final do cartão** (físico e virtuais aparecem separados) e **parcelas** (`parcela 3/5`), inclusive as **parcelas futuras** já lançadas com data. Isso permite separar compras por cartão (ex.: cartão adicional da esposa) e projetar faturas.
- **Pix:** o nome do recebedor vem em ~18% (empresas); o pagador nunca veio. Para Pix entre pessoas, o nome está só na **descrição** ("Pix enviado Fulano").
- **Ruído:** a conta Mercado Pago tem dezenas de `RESGATE_APLIC_FINANCEIRA` e "Rendimentos" diários (o saldo rende automaticamente). O app precisa esconder/agrupar isso.
- **Fatura em dobro:** o pagamento aparece na conta ("Pagamento de fatura") e no cartão ("Pagamento recebido"). Não pode contar como gasto.
- **Sinal dos valores:** na conta, saída é negativa; no cartão, compra é positiva e pagamento é negativo.
- **Detector de assinaturas** do script ainda confunde parcelas com assinaturas e variações de nome (ex.: `MERCADOLIVRE*MERC`). A versão do app deve usar `totalInstallments` para separar parcelas.

Fonte: [guia de uso pessoal do Meu Pluggy](https://docs.pluggy.ai/pt/docs/guides/meu-pluggy-personal-use).
