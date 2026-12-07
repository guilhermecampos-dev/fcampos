-- Serviços que o usuário marcou como "não é assinatura" (ex.: corridas de Uber).
CREATE TABLE assinaturas_ignoradas (
  servico   TEXT PRIMARY KEY,
  criado_em TEXT NOT NULL
);
