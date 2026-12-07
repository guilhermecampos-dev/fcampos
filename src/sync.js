// Sincronização: Pluggy -> D1.
// Lê cada item configurado, atualiza contas e grava/atualiza transações já classificadas.
// Campos preenchidos pelo usuário (pessoa, categoria_manual, observacao, apelido, visao)
// nunca são sobrescritos.

import { Pluggy } from './pluggy.js';
import { classificar, paraCentavos, dataLocal } from './classificar.js';

const LOTE = 50;

function diasAtras(dias, agora = new Date()) {
  return dataLocal(new Date(agora.getTime() - dias * 864e5).toISOString());
}

async function emLotes(db, statements) {
  for (let i = 0; i < statements.length; i += LOTE) {
    await db.batch(statements.slice(i, i + LOTE));
  }
}

export async function sincronizar(env, { fetchImpl, agora = new Date() } = {}) {
  const db = env.DB;
  const inicio = agora.toISOString();
  const { meta } = await db
    .prepare('INSERT INTO sincronizacoes (inicio) VALUES (?)')
    .bind(inicio)
    .run();
  const syncId = meta.last_row_id;

  const resumo = { itens: [], transacoes: 0, removidasPendentes: 0 };
  try {
    const itemIds = String(env.PLUGGY_ITEM_IDS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!itemIds.length) throw new Error('PLUGGY_ITEM_IDS está vazio.');

    const pluggy = new Pluggy({
      clientId: env.PLUGGY_CLIENT_ID,
      clientSecret: env.PLUGGY_CLIENT_SECRET,
      base: env.PLUGGY_BASE_URL || undefined,
      fetchImpl,
    });
    await pluggy.autenticar();

    for (const itemId of itemIds) {
      const item = await pluggy.item(itemId);
      await db
        .prepare(
          `INSERT INTO itens (id, conector, status, status_execucao, erro, atualizado_banco, consentimento_ate, sincronizado_em)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
           ON CONFLICT(id) DO UPDATE SET conector=?2, status=?3, status_execucao=?4, erro=?5,
             atualizado_banco=?6, consentimento_ate=?7, sincronizado_em=?8`,
        )
        .bind(
          item.id,
          item.connector?.name ?? null,
          item.status ?? null,
          item.executionStatus ?? null,
          item.error ? JSON.stringify(item.error) : null,
          item.lastUpdatedAt ?? null,
          item.consentExpiresAt ?? null,
          inicio,
        )
        .run();

      const resumoItem = { id: itemId, status: item.status, contas: [] };
      resumo.itens.push(resumoItem);
      if (item.error?.code === 'USER_AUTHORIZATION_EXPIRED') {
        resumoItem.aviso = 'Autorização vencida no Meu Pluggy: reconecte e confira se o ID do item mudou.';
        continue;
      }

      for (const conta of await pluggy.contas(itemId)) {
        await gravarConta(db, conta, itemId, inicio);

        const jaTem = await db
          .prepare('SELECT 1 FROM transacoes WHERE conta_id = ? LIMIT 1')
          .bind(conta.id)
          .first();
        const dias = jaTem ? Number(env.DIAS_RELEITURA || 45) : Number(env.DIAS_PRIMEIRA_CARGA || 365);
        const dateFrom = diasAtras(dias, agora);

        const brutas = await pluggy.transacoes(conta.id, { dateFrom });
        const linhas = brutas.map((t) => classificar(t, conta));
        await emLotes(db, linhas.map((l) => upsertTransacao(db, l, inicio)));

        // Lançamentos pendentes podem sumir ou trocar de id quando viram definitivos.
        const removidas = await removerPendentesSumidos(db, conta.id, dateFrom, new Set(linhas.map((l) => l.id)));

        resumo.transacoes += linhas.length;
        resumo.removidasPendentes += removidas;
        resumoItem.contas.push({ id: conta.id, tipo: conta.type, desde: dateFrom, transacoes: linhas.length });
      }
    }

    await db
      .prepare('UPDATE sincronizacoes SET fim = ?, ok = 1, resumo = ? WHERE id = ?')
      .bind(new Date().toISOString(), JSON.stringify(resumo), syncId)
      .run();
    return { ok: true, ...resumo };
  } catch (e) {
    const erro = e.detalhe ? `${e.message} ${JSON.stringify(e.detalhe)}` : String(e.message || e);
    await db
      .prepare('UPDATE sincronizacoes SET fim = ?, ok = 0, resumo = ?, erro = ? WHERE id = ?')
      .bind(new Date().toISOString(), JSON.stringify(resumo), erro, syncId)
      .run();
    return { ok: false, erro, ...resumo };
  }
}

function gravarConta(db, c, itemId, agora) {
  const credito = c.creditData || {};
  return db
    .prepare(
      `INSERT INTO contas (id, item_id, tipo, subtipo, nome, numero, saldo_centavos, limite_centavos,
         limite_disponivel_centavos, vencimento_fatura, atualizado_em)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)
       ON CONFLICT(id) DO UPDATE SET item_id=?2, tipo=?3, subtipo=?4, nome=?5, numero=?6, saldo_centavos=?7,
         limite_centavos=?8, limite_disponivel_centavos=?9, vencimento_fatura=?10, atualizado_em=?11`,
    )
    .bind(
      c.id,
      itemId,
      c.type,
      c.subtype ?? null,
      c.marketingName || c.name || null,
      c.number ?? null,
      paraCentavos(c.balance),
      paraCentavos(credito.creditLimit),
      paraCentavos(credito.availableCreditLimit),
      credito.balanceDueDate ?? null,
      agora,
    )
    .run();
}

function upsertTransacao(db, l, agora) {
  return db
    .prepare(
      `INSERT INTO transacoes (id, conta_id, data, data_hora, descricao, valor_centavos, natureza, categoria,
         categoria_pluggy, categoria_pluggy_id, operacao, status, contraparte, cartao_final, parcela_numero,
         parcela_total, fatura_mes, compra_data, bruto, criado_em, atualizado_em)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?20)
       ON CONFLICT(id) DO UPDATE SET conta_id=?2, data=?3, data_hora=?4, descricao=?5, valor_centavos=?6,
         natureza=?7, categoria=?8, categoria_pluggy=?9, categoria_pluggy_id=?10, operacao=?11, status=?12,
         contraparte=?13, cartao_final=?14, parcela_numero=?15, parcela_total=?16, fatura_mes=?17,
         compra_data=?18, bruto=?19, atualizado_em=?20`,
    )
    .bind(
      l.id,
      l.conta_id,
      l.data,
      l.data_hora,
      l.descricao,
      l.valor_centavos,
      l.natureza,
      l.categoria,
      l.categoria_pluggy,
      l.categoria_pluggy_id,
      l.operacao,
      l.status,
      l.contraparte,
      l.cartao_final,
      l.parcela_numero,
      l.parcela_total,
      l.fatura_mes,
      l.compra_data,
      l.bruto,
      agora,
    );
}

async function removerPendentesSumidos(db, contaId, dateFrom, idsRecebidos) {
  const { results } = await db
    .prepare("SELECT id FROM transacoes WHERE conta_id = ? AND status = 'PENDING' AND data >= ?")
    .bind(contaId, dateFrom)
    .all();
  const sumidos = results.map((r) => r.id).filter((id) => !idsRecebidos.has(id));
  await emLotes(
    db,
    sumidos.map((id) => db.prepare('DELETE FROM transacoes WHERE id = ?').bind(id)),
  );
  return sumidos.length;
}
