import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { criarD1, instantaneo } from './ajuda-d1.js';
import { pluggyFalso, somenteLeitura } from './ajuda-pluggy.js';

// The Worker's API against a local D1 (node:sqlite). Synthetic data only.
// INV-11 No session, no data: without the token (or off localhost when none is set), no data.

const TOKEN = 'token-sintetico-de-teste';

// `/api/sincronizar` and `scheduled()` build the client without fetchImpl, so the global fetch
// is replaced by the fake for this file: no request can leave the process.
const falsoGlobal = pluggyFalso();
const fetchOriginal = globalThis.fetch;
before(() => {
  globalThis.fetch = falsoGlobal.fetchImpl;
});
after(() => {
  globalThis.fetch = fetchOriginal;
});

function inserir(db, tabela, linha) {
  const colunas = Object.keys(linha);
  db.sqlite
    .prepare(`INSERT INTO ${tabela} (${colunas.join(', ')}) VALUES (${colunas.map(() => '?').join(', ')})`)
    .run(...Object.values(linha));
}

// Two accounts, one per view, and a month of transactions of every kind.
function bancoComDados() {
  const db = criarD1();
  inserir(db, 'itens', { id: 'item-sintetico' });
  inserir(db, 'contas', { id: 'corrente', item_id: 'item-sintetico', tipo: 'BANK', nome: 'Conta Sintetica', visao: 'casa', saldo_centavos: 150025 });
  inserir(db, 'contas', { id: 'cartao', item_id: 'item-sintetico', tipo: 'CREDIT', nome: 'Cartao Sintetico', visao: 'pessoal', saldo_centavos: 32050 });
  inserir(db, 'cartoes', { final: '1234', pessoa: 'Pessoa A' });
  let n = 0;
  const t = (conta_id, valor_centavos, natureza, extra = {}) =>
    inserir(db, 'transacoes', {
      id: `t${++n}`,
      conta_id,
      data: '2026-11-10',
      valor_centavos,
      natureza,
      descricao: `Lancamento sintetico ${n}`,
      categoria: 'Outros',
      status: 'POSTED',
      ...extra,
    });
  t('corrente', 500000, 'receita');
  t('corrente', -12000, 'gasto', { categoria: 'Mercado' });
  t('cartao', -3000, 'gasto', { categoria: 'Delivery', cartao_final: '1234' });
  t('cartao', 1000, 'estorno', { categoria: 'Delivery', cartao_final: '1234', pessoa: 'Pessoa B' });
  t('corrente', 250, 'rendimento');
  t('corrente', -20000, 'pagamento_fatura');
  t('corrente', -50000, 'transferencia_interna');
  t('corrente', -500, 'gasto', { status: 'PENDING', categoria_manual: 'Farmacia' });
  t('corrente', -7000, 'gasto', { data: '2026-10-15' }); // previous month
  t('corrente', -9900, 'gasto', { data: '2026-12-02' }); // next month
  t('cartao', -10000, 'gasto', {
    data: '2099-01-05',
    cartao_final: '1234',
    parcela_numero: 2,
    parcela_total: 3,
    fatura_mes: '2099-01',
    compra_data: '2098-12-05',
    descricao: 'Compra parcelada',
  });
  return db;
}

const pedir = (db, caminho, { host = 'localhost', metodo = 'GET', corpo, headers = {}, env = {} } = {}) =>
  worker.fetch(
    new Request(`http://${host}${caminho}`, {
      method: metodo,
      headers,
      body: corpo === undefined ? undefined : typeof corpo === 'string' ? corpo : JSON.stringify(corpo),
    }),
    { DB: db, ...env },
  );

async function pedirJson(db, caminho, opcoes) {
  const resp = await pedir(db, caminho, opcoes);
  return { status: resp.status, corpo: await resp.json() };
}

// A refusal carries the error message and nothing else.
async function assertRecusado(resp, contexto) {
  assert.equal(resp.status, 401, contexto);
  const corpo = await resp.json();
  assert.deepEqual(Object.keys(corpo), ['erro'], contexto);
}

const ROTAS_COM_DADOS = [
  '/api/contas',
  '/api/transacoes',
  '/api/resumo?mes=2026-11',
  '/api/status',
  '/api/cartoes',
  '/api/parcelas',
  '/api/assinaturas',
  '/api/categorias',
];

const ROTAS_DE_ESCRITA = [
  ['PATCH', '/api/transacoes/t2', { pessoa: 'Intrusa' }],
  ['PATCH', '/api/contas/corrente', { apelido: 'Intrusa' }],
  ['PUT', '/api/cartoes/1234', { pessoa: 'Intrusa' }],
  ['POST', '/api/assinaturas/ignorar', { servico: 'servico-novo' }],
  ['POST', '/api/assinaturas/restaurar', { servico: 'servico-ignorado' }],
];

const tabelasDeEscrita = (db) => ({
  transacoes: instantaneo(db, 'transacoes'),
  contas: instantaneo(db, 'contas'),
  cartoes: instantaneo(db, 'cartoes', 'final'),
  ignoradas: instantaneo(db, 'assinaturas_ignoradas', 'servico'),
});

// A refused write changes nothing.
async function assertEscritasRecusadas(db, opcoes, contexto) {
  const antes = tabelasDeEscrita(db);
  for (const [metodo, caminho, corpo] of ROTAS_DE_ESCRITA) {
    await assertRecusado(await pedir(db, caminho, { ...opcoes, metodo, corpo }), `${contexto} ${metodo} ${caminho}`);
  }
  assert.deepEqual(tabelasDeEscrita(db), antes, contexto);
}

// A refused sync never reaches Pluggy.
async function assertSincronizarRecusado(db, opcoes, contexto) {
  const antes = falsoGlobal.chamadas.length;
  await assertRecusado(await pedir(db, '/api/sincronizar', { ...opcoes, metodo: 'POST' }), `${contexto} sincronizar`);
  assert.equal(falsoGlobal.chamadas.length, antes, `${contexto} sincronizar called Pluggy`);
}

test('E01-REQ-11a INV-11: with a token set, a request without the right bearer token gets no data', async () => {
  const db = bancoComDados();
  inserir(db, 'assinaturas_ignoradas', { servico: 'servico-ignorado', criado_em: '2026-11-01' });
  const env = { API_TOKEN: TOKEN };
  const semToken = [
    {},
    { authorization: 'Bearer errado' },
    { authorization: `Basic ${TOKEN}` },
    { authorization: TOKEN },
    { authorization: `bearer ${TOKEN}` },
  ];
  for (const host of ['localhost', '127.0.0.1', 'example.com']) {
    for (const headers of semToken) {
      for (const caminho of ROTAS_COM_DADOS) {
        await assertRecusado(await pedir(db, caminho, { host, headers, env }), `${host} ${caminho} ${JSON.stringify(headers)}`);
      }
      await assertSincronizarRecusado(db, { host, headers, env }, `${host} ${JSON.stringify(headers)}`);
      await assertEscritasRecusadas(db, { host, headers, env }, `${host} ${JSON.stringify(headers)}`);
    }
  }

  // Positive control: the right token gets the data, from any host.
  const ok = await pedirJson(db, '/api/contas', { host: 'example.com', headers: { authorization: `Bearer ${TOKEN}` }, env });
  assert.equal(ok.status, 200);
  assert.deepEqual(ok.corpo.map((c) => c.id).sort(), ['cartao', 'corrente']);
});

test('E01-REQ-11b INV-11: with no token set, only localhost gets data', async () => {
  const db = bancoComDados();
  inserir(db, 'assinaturas_ignoradas', { servico: 'servico-ignorado', criado_em: '2026-11-01' });
  for (const host of ['example.com', '192.168.0.10', 'localhost.example.com']) {
    for (const caminho of ROTAS_COM_DADOS) {
      await assertRecusado(await pedir(db, caminho, { host }), `${host} ${caminho}`);
    }
    await assertSincronizarRecusado(db, { host }, host);
    await assertEscritasRecusadas(db, { host }, host);
  }
  for (const host of ['localhost', '127.0.0.1', '[::1]']) {
    const r = await pedirJson(db, '/api/contas', { host });
    assert.equal(r.status, 200, host);
    assert.equal(r.corpo.length, 2, host);
  }
});

test('E01-REQ-11a: the health check and the root page are public and hold no data', async () => {
  const db = bancoComDados();
  const saude = await pedirJson(db, '/api/saude', { host: 'example.com', env: { API_TOKEN: TOKEN } });
  assert.deepEqual(saude, { status: 200, corpo: { ok: true } });
  const raiz = await pedir(db, '/', { host: 'example.com', env: { API_TOKEN: TOKEN } });
  assert.equal(raiz.status, 200);
  assert.match(raiz.headers.get('content-type'), /text\/plain/);
});

test('E01-REQ-07 INV-3 INV-4: monthly sums count income and spending minus refunds, nothing else', async () => {
  const db = bancoComDados();
  const { status, corpo: r } = await pedirJson(db, '/api/resumo?mes=2026-11');
  assert.equal(status, 200);
  assert.equal(r.mes, '2026-11');
  assert.equal(r.entradas_centavos, 500000); // receita only
  assert.equal(r.gastos_centavos, 12000 + 3000 + 500 - 1000); // gasto minus estorno
  assert.equal(r.saldo_do_mes_centavos, 500000 - 14500);
  assert.equal(r.rendimentos_centavos, 250); // yields stay out of income
  assert.equal(r.qtd_gastos, 3);
  assert.equal(r.qtd_pendentes, 1);
  assert.equal(r.mes_anterior, '2026-10');
  assert.equal(r.gastos_mes_anterior_centavos, 7000);

  assert.deepEqual(
    r.por_categoria.map((c) => [c.categoria, c.total]),
    [['Mercado', 12000], ['Delivery', 2000], ['Farmacia', 500]],
  );
  assert.deepEqual(
    Object.fromEntries(r.por_pessoa.map((p) => [p.pessoa, p.total])),
    { 'Sem dono': 12500, 'Pessoa A': 3000, 'Pessoa B': -1000 },
  );

  // The view filter keeps only that view's accounts.
  const casa = (await pedirJson(db, '/api/resumo?mes=2026-11&visao=casa')).corpo;
  assert.equal(casa.visao, 'casa');
  assert.equal(casa.gastos_centavos, 12500);
  assert.deepEqual(casa.por_conta.map((c) => c.id), ['corrente']);

  // January looks back to December of the year before.
  const janeiro = (await pedirJson(db, '/api/resumo?mes=2027-01')).corpo;
  assert.equal(janeiro.mes_anterior, '2026-12');
  assert.equal(janeiro.gastos_mes_anterior_centavos, 9900);
});

test('E01-REQ-07 INV-3 INV-4: the previous month in /api/resumo is spending minus refunds, nothing else', async () => {
  const db = bancoComDados(); // October already holds one 70.00 purchase on the checking account
  const outubro = (id, conta_id, valor_centavos, natureza) =>
    inserir(db, 'transacoes', { id, conta_id, data: '2026-10-20', valor_centavos, natureza });
  outubro('o1', 'cartao', 1500, 'estorno');
  outubro('o2', 'corrente', 300000, 'receita');
  outubro('o3', 'corrente', 120, 'rendimento');
  outubro('o4', 'corrente', -20000, 'pagamento_fatura');
  outubro('o5', 'corrente', -50000, 'transferencia_interna');

  const todas = (await pedirJson(db, '/api/resumo?mes=2026-11')).corpo;
  assert.equal(todas.gastos_mes_anterior_centavos, 7000 - 1500);
  // The refund is on the card, which is outside the `casa` view.
  const casa = (await pedirJson(db, '/api/resumo?mes=2026-11&visao=casa')).corpo;
  assert.equal(casa.gastos_mes_anterior_centavos, 7000);
});

test('E01-REQ-11b: positive control, the read routes answer on localhost', async () => {
  const db = bancoComDados();

  const lista = (await pedirJson(db, '/api/transacoes?mes=2026-11&conta=corrente&visao=casa&limite=5')).corpo;
  assert.ok(lista.length > 0 && lista.every((t) => t.conta_id === 'corrente' && t.natureza !== 'rendimento'));
  const rendimentos = (await pedirJson(db, '/api/transacoes?natureza=rendimento')).corpo;
  assert.deepEqual(rendimentos.map((t) => t.valor_centavos), [250]);
  const futuras = (await pedirJson(db, '/api/transacoes?futuras=1&incluir_rendimentos=1&visao=pessoal')).corpo;
  assert.ok(futuras.some((t) => t.data === '2099-01-05'));

  const parcelas = (await pedirJson(db, '/api/parcelas')).corpo;
  assert.deepEqual(parcelas.por_fatura, [{ fatura_mes: '2099-01', total: 10000, qtd: 1 }]);
  assert.equal(parcelas.compras[0].descricao, 'Compra parcelada');

  const cartoes = (await pedirJson(db, '/api/cartoes')).corpo;
  assert.equal(cartoes[0].final, '1234');
  assert.equal(cartoes[0].pessoa, 'Pessoa A');

  const categorias = (await pedirJson(db, '/api/categorias')).corpo;
  assert.ok(categorias.includes('Farmacia') && categorias.includes('Mercado'));

  const status = (await pedirJson(db, '/api/status')).corpo;
  assert.equal(status.itens.length, 1);
  assert.equal(status.ultima_sincronizacao, null);

  const assinaturas = await pedirJson(db, '/api/assinaturas?visao=casa');
  assert.equal(assinaturas.status, 200);
  assert.ok(Array.isArray(assinaturas.corpo.assinaturas));
});

test('E01-REQ-11b: positive control, the write routes on localhost change only user-owned data', async () => {
  const db = bancoComDados();

  assert.deepEqual((await pedirJson(db, '/api/assinaturas/ignorar', { metodo: 'POST', corpo: { servico: 'servico-x' } })).corpo, { ok: true });
  assert.deepEqual((await pedirJson(db, '/api/assinaturas')).corpo.ignoradas, ['servico-x']);
  assert.equal((await pedirJson(db, '/api/assinaturas/ignorar', { metodo: 'POST', corpo: {} })).status, 400);
  await pedirJson(db, '/api/assinaturas/restaurar', { metodo: 'POST', corpo: { servico: 'servico-x' } });
  assert.deepEqual((await pedirJson(db, '/api/assinaturas')).corpo.ignoradas, []);

  const tx = (await pedirJson(db, '/api/transacoes/t2', { metodo: 'PATCH', corpo: { pessoa: 'Pessoa B', observacao: '' } })).corpo;
  assert.deepEqual(tx, { id: 't2', pessoa: 'Pessoa B', categoria_manual: null, observacao: null });
  assert.ok((await pedirJson(db, '/api/transacoes/t2', { metodo: 'PATCH', corpo: { valor_centavos: 1 } })).corpo.erro);
  assert.equal(db.sqlite.prepare("SELECT valor_centavos FROM transacoes WHERE id = 't2'").get().valor_centavos, -12000);

  const conta = (await pedirJson(db, '/api/contas/cartao', { metodo: 'PATCH', corpo: { apelido: 'Cartao da casa', visao: 'casa' } })).corpo;
  assert.deepEqual(conta, { id: 'cartao', nome: 'Cartao Sintetico', apelido: 'Cartao da casa', visao: 'casa' });
  assert.ok((await pedirJson(db, '/api/contas/cartao', { metodo: 'PATCH', corpo: { visao: 'outra' } })).corpo.erro);
  assert.ok((await pedirJson(db, '/api/contas/cartao', { metodo: 'PATCH', corpo: { saldo_centavos: 0 } })).corpo.erro);
  assert.equal(db.sqlite.prepare("SELECT saldo_centavos FROM contas WHERE id = 'cartao'").get().saldo_centavos, 32050);

  const cartao = (await pedirJson(db, '/api/cartoes/5678', { metodo: 'PUT', corpo: { pessoa: 'Pessoa B' } })).corpo;
  assert.deepEqual(cartao, { final: '5678', pessoa: 'Pessoa B', apelido: null });

  assert.equal((await pedirJson(db, '/api/nao-existe')).status, 404);
  assert.equal((await pedirJson(db, '/api/cartoes/12', { metodo: 'PUT', corpo: {} })).status, 404);
});

test('API: an unexpected error answers 500 with the message only', async (t) => {
  t.mock.method(console, 'error', () => {});
  const db = bancoComDados();
  const r = await pedirJson(db, '/api/assinaturas/ignorar', { metodo: 'POST', corpo: 'not json' });
  assert.equal(r.status, 500);
  assert.deepEqual(Object.keys(r.corpo), ['erro']);
});

test('E01-REQ-08 INV-7: the sync route and the cron only read from Pluggy', async () => {
  const db = criarD1();
  const env = { PLUGGY_CLIENT_ID: 'cliente-sintetico', PLUGGY_CLIENT_SECRET: 'segredo-sintetico', PLUGGY_ITEM_IDS: 'item-ausente' };

  // The fake has no such item: the sync fails cleanly, and only after reading.
  const r = await pedirJson(db, '/api/sincronizar', { metodo: 'POST', env });
  assert.equal(r.status, 200);
  assert.equal(r.corpo.ok, false);
  assert.match(r.corpo.erro, /GET \/items\/item-ausente -> HTTP 404/);

  const esperas = [];
  await worker.scheduled({}, { DB: db, ...env }, { waitUntil: (p) => esperas.push(p) });
  await Promise.all(esperas);
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM sincronizacoes WHERE ok = 0').get().n, 2);
  somenteLeitura(falsoGlobal.chamadas);
});
