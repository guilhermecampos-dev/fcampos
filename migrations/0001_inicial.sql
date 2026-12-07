-- FCampos: estrutura inicial.
-- Valores em centavos (inteiros). Datas no horário de Brasília (YYYY-MM-DD).

-- Uma conexão do Meu Pluggy (um banco conectado).
CREATE TABLE itens (
  id                TEXT PRIMARY KEY,
  conector          TEXT,
  status            TEXT,
  status_execucao   TEXT,
  erro              TEXT,
  atualizado_banco  TEXT,  -- quando o Meu Pluggy leu o banco pela última vez
  consentimento_ate TEXT,  -- a autorização vence; renovar no meu.pluggy.ai
  sincronizado_em   TEXT   -- quando o FCampos leu a Pluggy pela última vez
);

-- Contas correntes e cartões de crédito.
CREATE TABLE contas (
  id                         TEXT PRIMARY KEY,
  item_id                    TEXT NOT NULL REFERENCES itens(id),
  tipo                       TEXT NOT NULL,  -- BANK | CREDIT
  subtipo                    TEXT,
  nome                       TEXT,
  numero                     TEXT,
  saldo_centavos             INTEGER,        -- conta: saldo; cartão: fatura em aberto
  limite_centavos            INTEGER,
  limite_disponivel_centavos INTEGER,
  vencimento_fatura          TEXT,
  -- Campos do usuário (a sincronização não sobrescreve):
  apelido                    TEXT,
  visao                      TEXT NOT NULL DEFAULT 'pessoal',  -- casa | pessoal
  atualizado_em              TEXT
);

-- Lançamentos. Sinal do ponto de vista do bolso: + entrou, - saiu.
CREATE TABLE transacoes (
  id                  TEXT PRIMARY KEY,
  conta_id            TEXT NOT NULL REFERENCES contas(id),
  data                TEXT NOT NULL,
  data_hora           TEXT,
  descricao           TEXT,
  valor_centavos      INTEGER NOT NULL,
  -- gasto | receita | rendimento | estorno | transferencia_interna | pagamento_fatura
  natureza            TEXT NOT NULL,
  categoria           TEXT,
  categoria_pluggy    TEXT,
  categoria_pluggy_id TEXT,
  operacao            TEXT,
  status              TEXT,   -- POSTED | PENDING (parcelas futuras ficam PENDING)
  contraparte         TEXT,
  cartao_final        TEXT,
  parcela_numero      INTEGER,
  parcela_total       INTEGER,
  fatura_mes          TEXT,   -- YYYY-MM da fatura prevista
  compra_data         TEXT,
  -- Campos do usuário (a sincronização não sobrescreve):
  pessoa              TEXT,
  categoria_manual    TEXT,
  observacao          TEXT,
  bruto               TEXT,   -- JSON original da Pluggy, para reprocessar regras
  criado_em           TEXT,
  atualizado_em       TEXT
);
CREATE INDEX idx_transacoes_data ON transacoes(data);
CREATE INDEX idx_transacoes_conta_data ON transacoes(conta_id, data);
CREATE INDEX idx_transacoes_natureza ON transacoes(natureza, data);

-- De quem é cada cartão (final de 4 dígitos), para separar "você" e "ela".
CREATE TABLE cartoes (
  final   TEXT PRIMARY KEY,
  pessoa  TEXT,
  apelido TEXT
);

-- Histórico das sincronizações.
CREATE TABLE sincronizacoes (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  inicio  TEXT NOT NULL,
  fim     TEXT,
  ok      INTEGER,
  resumo  TEXT,
  erro    TEXT
);
