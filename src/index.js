// FCampos: Worker da Cloudflare.
//  - scheduled(): sincroniza com a Pluggy 2x por dia (ver wrangler.toml).
//  - fetch(): API JSON que as telas vão usar.
//
// Proteção: se API_TOKEN estiver definido, toda a /api exige "Authorization: Bearer <token>".
// Sem API_TOKEN, a API só responde em localhost (desenvolvimento).

import { sincronizar } from './sync.js';
import { detectarAssinaturas } from './assinaturas.js';
import { dataLocal } from './classificar.js';

export default {
  async scheduled(_evento, env, ctx) {
    ctx.waitUntil(sincronizar(env));
  },

  async fetch(req, env) {
    const url = new URL(req.url);
    try {
      if (url.pathname === '/api/saude') return json({ ok: true });
      if (url.pathname.startsWith('/api/')) {
        if (!autorizado(req, url, env)) return json({ erro: 'Não autorizado.' }, 401);
        return await rotear(req, url, env);
      }
      return new Response('FCampos API. As telas vêm na próxima etapa.', {
        headers: { 'content-type': 'text/plain; charset=utf-8' },
      });
    } catch (e) {
      console.error(e);
      return json({ erro: String(e.message || e) }, 500);
    }
  },
};

function autorizado(req, url, env) {
  if (env.API_TOKEN) return req.headers.get('authorization') === `Bearer ${env.API_TOKEN}`;
  return ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
}

function json(dados, status = 200) {
  return new Response(JSON.stringify(dados, null, 2), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

const hoje = () => dataLocal(new Date().toISOString());
const mesAtual = () => hoje().slice(0, 7);
const MES = /^\d{4}-\d{2}$/;
const VISOES = new Set(['casa', 'pessoal']);

async function rotear(req, url, env) {
  const db = env.DB;
  const p = url.pathname;
  const m = req.method;

  if (p === '/api/sincronizar' && m === 'POST') return json(await sincronizar(env));
  if (p === '/api/status' && m === 'GET') return json(await status(db));
  if (p === '/api/contas' && m === 'GET') return json(await contas(db));
  if (p === '/api/resumo' && m === 'GET') return json(await resumo(db, url.searchParams));
  if (p === '/api/transacoes' && m === 'GET') return json(await transacoes(db, url.searchParams));
  if (p === '/api/assinaturas' && m === 'GET') return json(await assinaturas(db, url.searchParams));
  if (p === '/api/parcelas' && m === 'GET') return json(await parcelas(db, url.searchParams));
  if (p === '/api/cartoes' && m === 'GET') return json(await cartoes(db));
  if (p === '/api/categorias' && m === 'GET') return json(await categorias(db));
  if (p === '/api/assinaturas/ignorar' && m === 'POST') {
    const { servico } = await req.json();
    if (!servico) return json({ erro: 'Envie servico.' }, 400);
    await db
      .prepare('INSERT OR IGNORE INTO assinaturas_ignoradas (servico, criado_em) VALUES (?, ?)')
      .bind(servico, new Date().toISOString())
      .run();
    return json({ ok: true });
  }
  if (p === '/api/assinaturas/restaurar' && m === 'POST') {
    const { servico } = await req.json();
    await db.prepare('DELETE FROM assinaturas_ignoradas WHERE servico = ?').bind(servico || '').run();
    return json({ ok: true });
  }

  let r;
  if ((r = p.match(/^\/api\/transacoes\/([^/]+)$/)) && m === 'PATCH') {
    return json(await editarTransacao(db, decodeURIComponent(r[1]), await req.json()));
  }
  if ((r = p.match(/^\/api\/contas\/([^/]+)$/)) && m === 'PATCH') {
    return json(await editarConta(db, decodeURIComponent(r[1]), await req.json()));
  }
  if ((r = p.match(/^\/api\/cartoes\/(\d{4})$/)) && m === 'PUT') {
    return json(await salvarCartao(db, r[1], await req.json()));
  }
  return json({ erro: 'Rota não encontrada.' }, 404);
}

// Filtro por visão (casa/pessoal) via conta.
function filtroVisao(params, alias = 'c') {
  const visao = params.get('visao');
  return VISOES.has(visao) ? { sql: ` AND ${alias}.visao = ?`, args: [visao] } : { sql: '', args: [] };
}

async function status(db) {
  const itens = (await db.prepare('SELECT * FROM itens').all()).results;
  const ultima = await db.prepare('SELECT * FROM sincronizacoes ORDER BY id DESC LIMIT 1').first();
  return { itens, ultima_sincronizacao: ultima };
}

async function contas(db) {
  return (await db.prepare('SELECT * FROM contas ORDER BY tipo, nome').all()).results;
}

async function resumo(db, params) {
  const mes = MES.test(params.get('mes') || '') ? params.get('mes') : mesAtual();
  const v = filtroVisao(params);
  const base = `FROM transacoes t JOIN contas c ON c.id = t.conta_id
                LEFT JOIN cartoes k ON k.final = t.cartao_final
                WHERE substr(t.data, 1, 7) = ?${v.sql}`;
  const args = [mes, ...v.args];

  const totais = await db
    .prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN t.natureza = 'receita' THEN t.valor_centavos END), 0) AS entradas,
         COALESCE(SUM(CASE WHEN t.natureza = 'gasto' THEN -t.valor_centavos END), 0) AS gastos,
         COALESCE(SUM(CASE WHEN t.natureza = 'estorno' THEN t.valor_centavos END), 0) AS estornos,
         COALESCE(SUM(CASE WHEN t.natureza = 'rendimento' THEN t.valor_centavos END), 0) AS rendimentos,
         COUNT(CASE WHEN t.natureza = 'gasto' THEN 1 END) AS qtd_gastos,
         COUNT(CASE WHEN t.status = 'PENDING' THEN 1 END) AS qtd_pendentes
       ${base}`,
    )
    .bind(...args)
    .first();

  const porCategoria = (
    await db
      .prepare(
        `SELECT COALESCE(t.categoria_manual, t.categoria) AS categoria,
                SUM(-t.valor_centavos) AS total, COUNT(*) AS qtd
         ${base} AND t.natureza IN ('gasto', 'estorno')
         GROUP BY 1 HAVING total <> 0 ORDER BY total DESC`,
      )
      .bind(...args)
      .all()
  ).results;

  const porPessoa = (
    await db
      .prepare(
        `SELECT COALESCE(t.pessoa, k.pessoa, 'Sem dono') AS pessoa, SUM(-t.valor_centavos) AS total, COUNT(*) AS qtd
         ${base} AND t.natureza IN ('gasto', 'estorno')
         GROUP BY 1 ORDER BY total DESC`,
      )
      .bind(...args)
      .all()
  ).results;

  const porConta = (
    await db
      .prepare(
        `SELECT c.id, COALESCE(c.apelido, c.nome) AS conta, c.tipo, SUM(-t.valor_centavos) AS total, COUNT(*) AS qtd
         ${base} AND t.natureza IN ('gasto', 'estorno')
         GROUP BY c.id ORDER BY total DESC`,
      )
      .bind(...args)
      .all()
  ).results;

  const [ano, mm] = mes.split('-').map(Number);
  const mesAnterior = mm === 1 ? `${ano - 1}-12` : `${ano}-${String(mm - 1).padStart(2, '0')}`;
  const anterior = await db
    .prepare(
      `SELECT COALESCE(SUM(CASE WHEN t.natureza = 'gasto' THEN -t.valor_centavos
                                WHEN t.natureza = 'estorno' THEN -t.valor_centavos END), 0) AS gastos
       FROM transacoes t JOIN contas c ON c.id = t.conta_id
       WHERE substr(t.data, 1, 7) = ?${v.sql}`,
    )
    .bind(mesAnterior, ...v.args)
    .first();

  const gastoLiquido = totais.gastos - totais.estornos;
  return {
    mes,
    mes_anterior: mesAnterior,
    gastos_mes_anterior_centavos: anterior.gastos,
    visao: params.get('visao') || 'todas',
    entradas_centavos: totais.entradas,
    gastos_centavos: gastoLiquido,
    saldo_do_mes_centavos: totais.entradas - gastoLiquido,
    rendimentos_centavos: totais.rendimentos,
    qtd_gastos: totais.qtd_gastos,
    qtd_pendentes: totais.qtd_pendentes,
    por_categoria: porCategoria,
    por_pessoa: porPessoa,
    por_conta: porConta,
    observacao:
      'Pagamento de fatura e transferências entre contas próprias não contam como gasto. ' +
      'Compras no cartão entram na data de cada parcela.',
  };
}

async function transacoes(db, params) {
  const filtros = [];
  const args = [];
  const mes = params.get('mes');
  if (mes && MES.test(mes)) {
    filtros.push('substr(t.data, 1, 7) = ?');
    args.push(mes);
  }
  if (params.get('conta')) {
    filtros.push('t.conta_id = ?');
    args.push(params.get('conta'));
  }
  if (params.get('natureza')) {
    filtros.push('t.natureza = ?');
    args.push(params.get('natureza'));
  } else if (params.get('incluir_rendimentos') !== '1') {
    filtros.push("t.natureza <> 'rendimento'");
  }
  if (params.get('futuras') !== '1') {
    filtros.push('t.data <= ?');
    args.push(hoje());
  }
  const v = filtroVisao(params);
  const limite = Math.min(Number(params.get('limite')) || 200, 1000);
  const where = filtros.length ? `WHERE ${filtros.join(' AND ')}${v.sql}` : v.sql ? `WHERE 1=1${v.sql}` : '';

  return (
    await db
      .prepare(
        `SELECT t.id, t.data, t.descricao, t.valor_centavos, t.natureza,
                COALESCE(t.categoria_manual, t.categoria) AS categoria, t.contraparte, t.status,
                t.cartao_final, t.parcela_numero, t.parcela_total, t.fatura_mes,
                COALESCE(t.pessoa, k.pessoa) AS pessoa, t.observacao,
                t.conta_id, COALESCE(c.apelido, c.nome) AS conta, c.tipo AS conta_tipo
         FROM transacoes t JOIN contas c ON c.id = t.conta_id
         LEFT JOIN cartoes k ON k.final = t.cartao_final
         ${where}
         ORDER BY t.data DESC, t.data_hora DESC LIMIT ?`,
      )
      .bind(...args, ...v.args, limite)
      .all()
  ).results;
}

async function assinaturas(db, params) {
  const v = filtroVisao(params);
  // 6 meses bastam para ver a recorrência.
  const desde = dataLocal(new Date(Date.now() - 190 * 864e5).toISOString());
  const linhas = (
    await db
      .prepare(
        `SELECT t.* FROM transacoes t JOIN contas c ON c.id = t.conta_id
         WHERE t.natureza = 'gasto' AND t.data >= ?${v.sql}`,
      )
      .bind(desde, ...v.args)
      .all()
  ).results;
  const ignoradas = new Set(
    (await db.prepare('SELECT servico FROM assinaturas_ignoradas').all()).results.map((r) => r.servico),
  );
  const r = detectarAssinaturas(linhas, { hoje: hoje() });
  const manter = (a) => !ignoradas.has(a.servico);
  const lista = r.assinaturas.filter(manter);
  return {
    assinaturas: lista,
    possiveis_novas: r.possiveis_novas.filter(manter),
    total_mensal_centavos: lista.reduce((s, a) => s + a.valor_centavos, 0),
    ignoradas: [...ignoradas].sort(),
  };
}

async function cartoes(db) {
  return (
    await db
      .prepare(
        `SELECT t.cartao_final AS final, k.pessoa, k.apelido, COUNT(*) AS qtd,
                MAX(CASE WHEN t.data <= date('now', '-3 hours') THEN t.data END) AS ultima_compra
         FROM transacoes t LEFT JOIN cartoes k ON k.final = t.cartao_final
         WHERE t.cartao_final IS NOT NULL AND t.natureza = 'gasto'
         GROUP BY t.cartao_final ORDER BY qtd DESC`,
      )
      .all()
  ).results;
}

async function categorias(db) {
  return (
    await db
      .prepare(
        `SELECT DISTINCT COALESCE(categoria_manual, categoria) AS categoria FROM transacoes
         WHERE categoria IS NOT NULL ORDER BY 1`,
      )
      .all()
  ).results.map((r) => r.categoria);
}

async function parcelas(db, params) {
  const v = filtroVisao(params);
  const porFatura = (
    await db
      .prepare(
        `SELECT t.fatura_mes, SUM(-t.valor_centavos) AS total, COUNT(*) AS qtd
         FROM transacoes t JOIN contas c ON c.id = t.conta_id
         WHERE t.parcela_total IS NOT NULL AND t.data > ?${v.sql}
         GROUP BY t.fatura_mes ORDER BY t.fatura_mes`,
      )
      .bind(hoje(), ...v.args)
      .all()
  ).results;
  const compras = (
    await db
      .prepare(
        `SELECT t.descricao, t.cartao_final, t.compra_data, t.parcela_total,
                MIN(t.parcela_numero) AS proxima_parcela, -MIN(t.valor_centavos) AS valor_parcela,
                COUNT(*) AS restantes, SUM(-t.valor_centavos) AS total_restante, MAX(t.fatura_mes) AS ultima_fatura
         FROM transacoes t JOIN contas c ON c.id = t.conta_id
         WHERE t.parcela_total IS NOT NULL AND t.data > ?${v.sql}
         GROUP BY t.descricao, t.cartao_final, t.compra_data, t.parcela_total
         ORDER BY total_restante DESC`,
      )
      .bind(hoje(), ...v.args)
      .all()
  ).results;
  return { por_fatura: porFatura, compras };
}

async function editarTransacao(db, id, corpo) {
  const campos = ['pessoa', 'categoria_manual', 'observacao'].filter((c) => c in corpo);
  if (!campos.length) return { erro: 'Envie pessoa, categoria_manual e/ou observacao.' };
  await db
    .prepare(`UPDATE transacoes SET ${campos.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`)
    .bind(...campos.map((c) => corpo[c] || null), id)
    .run();
  return db.prepare('SELECT id, pessoa, categoria_manual, observacao FROM transacoes WHERE id = ?').bind(id).first();
}

async function editarConta(db, id, corpo) {
  if ('visao' in corpo && !VISOES.has(corpo.visao)) return { erro: 'visao deve ser "casa" ou "pessoal".' };
  const campos = ['apelido', 'visao'].filter((c) => c in corpo);
  if (!campos.length) return { erro: 'Envie apelido e/ou visao.' };
  await db
    .prepare(`UPDATE contas SET ${campos.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`)
    .bind(...campos.map((c) => corpo[c] || null), id)
    .run();
  return db.prepare('SELECT id, nome, apelido, visao FROM contas WHERE id = ?').bind(id).first();
}

async function salvarCartao(db, final, corpo) {
  await db
    .prepare(
      `INSERT INTO cartoes (final, pessoa, apelido) VALUES (?1, ?2, ?3)
       ON CONFLICT(final) DO UPDATE SET pessoa = ?2, apelido = ?3`,
    )
    .bind(final, corpo.pessoa || null, corpo.apelido || null)
    .run();
  return db.prepare('SELECT * FROM cartoes WHERE final = ?').bind(final).first();
}
