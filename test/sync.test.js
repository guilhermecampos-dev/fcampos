import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sincronizar } from '../src/sync.js';
import worker from '../src/index.js';
import { criarD1, instantaneo } from './ajuda-d1.js';
import { pluggyFalso, somenteLeitura, rotas } from './ajuda-pluggy.js';

// Sync against a local D1 (node:sqlite) and a recording fake of Pluggy. Synthetic data only.
// INV-7 Read only, INV-8 Partner's edit wins, INV-14 Never fake zeros.

const AGORA = new Date('2026-12-10T15:00:00.000Z');

const ITEM = {
  id: 'item-sintetico',
  connector: { name: 'Banco Sintetico' },
  status: 'UPDATED',
  executionStatus: 'SUCCESS',
  lastUpdatedAt: '2026-12-10T12:00:00.000Z',
  consentExpiresAt: '2027-12-10T12:00:00.000Z',
};
const CORRENTE = {
  id: 'conta-corrente',
  itemId: ITEM.id,
  type: 'BANK',
  subtype: 'CHECKING_ACCOUNT',
  name: 'Conta Sintetica',
  number: '0001',
  balance: 1500.25,
};
const CARTAO = {
  id: 'conta-cartao',
  itemId: ITEM.id,
  type: 'CREDIT',
  subtype: 'CREDIT_CARD',
  name: 'Cartao Sintetico',
  number: '9999',
  balance: 320.5,
  creditData: { creditLimit: 5000, availableCreditLimit: 4679.5, balanceDueDate: '2026-12-20' },
};

const tx = (id, conta, amount, extra = {}) => ({
  id,
  accountId: conta.id,
  date: '2026-12-05T15:00:00.000Z',
  description: `Compra sintetica ${id}`,
  amount,
  status: 'POSTED',
  ...extra,
});

// BANK transactions over two pages, CREDIT over one.
const PAGINAS = {
  [CORRENTE.id]: [[tx('t1', CORRENTE, -12.34), tx('t2', CORRENTE, 2500)], [tx('t3', CORRENTE, -40)]],
  [CARTAO.id]: [[tx('c1', CARTAO, 89.9)]],
};

const falsoCompleto = (extra = {}) => pluggyFalso({ itens: [ITEM], contas: [CORRENTE, CARTAO], paginas: PAGINAS, ...extra });

const sincronizarCom = (db, { fetchImpl }) =>
  sincronizar(
    {
      DB: db,
      PLUGGY_CLIENT_ID: 'cliente-sintetico',
      PLUGGY_CLIENT_SECRET: 'segredo-sintetico',
      PLUGGY_ITEM_IDS: ITEM.id,
    },
    { fetchImpl, agora: AGORA },
  );

// Partner edits go through the real API, on localhost (no API_TOKEN).
async function editar(db, caminho, corpo, metodo = 'PATCH') {
  const resp = await worker.fetch(
    new Request(`http://localhost${caminho}`, { method: metodo, body: JSON.stringify(corpo) }),
    { DB: db },
  );
  assert.equal(resp.status, 200);
  return resp.json();
}

const linha = (db, tabela, id) => db.sqlite.prepare(`SELECT * FROM ${tabela} WHERE id = ?`).get(id);
const ultimaSincronizacao = (db) => db.sqlite.prepare('SELECT * FROM sincronizacoes ORDER BY id DESC LIMIT 1').get();

test('E01-REQ-08a/b INV-7: a full sync only authenticates and reads', async () => {
  const db = criarD1();
  const falso = falsoCompleto();
  const r = await sincronizarCom(db, falso);

  assert.equal(r.ok, true);
  assert.deepEqual(rotas(falso.chamadas), [
    'POST /auth',
    `GET /items/${ITEM.id}`,
    'GET /accounts',
    'GET /v2/transactions',
    'GET /v2/transactions',
    'GET /v2/transactions',
  ]);
  somenteLeitura(falso.chamadas);

  // Page 2 repeats the query (accountId, dateFrom) and adds only the cursor.
  const [p1, p2] = falso.chamadas.filter((c) => c.caminho === '/v2/transactions');
  assert.equal(p2.busca.get('accountId'), CORRENTE.id);
  assert.equal(p2.busca.get('dateFrom'), p1.busca.get('dateFrom'));
  assert.equal(p2.busca.get('after'), 'p1');

  assert.equal(r.transacoes, 4);
  assert.deepEqual(instantaneo(db, 'transacoes').map((t) => t.id), ['c1', 't1', 't2', 't3']);
  assert.equal(linha(db, 'contas', CORRENTE.id).saldo_centavos, 150025);
  assert.equal(ultimaSincronizacao(db).ok, 1);
});

test("E01-REQ-09a/b INV-8: a sync keeps the partner's edits and updates Pluggy's columns", async () => {
  const db = criarD1();
  await sincronizarCom(db, falsoCompleto());

  await editar(db, '/api/transacoes/t1', { pessoa: 'Pessoa A', categoria_manual: 'Mercado', observacao: 'nota sintetica' });
  await editar(db, `/api/contas/${CORRENTE.id}`, { apelido: 'Conta da casa', visao: 'casa' });

  const mudado = pluggyFalso({
    itens: [ITEM],
    contas: [{ ...CORRENTE, name: 'Conta Renomeada', balance: 999.99 }, CARTAO],
    paginas: {
      ...PAGINAS,
      [CORRENTE.id]: [[tx('t1', CORRENTE, -56.78, { description: 'Descricao nova' }), tx('t2', CORRENTE, 2500)], [tx('t3', CORRENTE, -40)]],
    },
  });
  const r = await sincronizarCom(db, mudado);
  assert.equal(r.ok, true);
  somenteLeitura(mudado.chamadas);

  const t1 = linha(db, 'transacoes', 't1');
  assert.deepEqual(
    { pessoa: t1.pessoa, categoria_manual: t1.categoria_manual, observacao: t1.observacao },
    { pessoa: 'Pessoa A', categoria_manual: 'Mercado', observacao: 'nota sintetica' },
  );
  assert.equal(t1.valor_centavos, -5678);
  assert.equal(t1.descricao, 'Descricao nova');

  const conta = linha(db, 'contas', CORRENTE.id);
  assert.deepEqual({ apelido: conta.apelido, visao: conta.visao }, { apelido: 'Conta da casa', visao: 'casa' });
  assert.equal(conta.nome, 'Conta Renomeada');
  assert.equal(conta.saldo_centavos, 99999);
});

test("E01-REQ-09c INV-8: a pending transaction that posts under a new id loses the partner's edits (known gap INV-8, fixed by E04)", async () => {
  const db = criarD1();
  const pendente = tx('p1', CORRENTE, -30, { status: 'PENDING' });
  await sincronizarCom(db, pluggyFalso({ itens: [ITEM], contas: [CORRENTE], paginas: { [CORRENTE.id]: [[pendente]] } }));
  await editar(db, '/api/transacoes/p1', { pessoa: 'Pessoa B', categoria_manual: 'Farmacia', observacao: 'nota' });

  const postada = { ...pendente, id: 'p1-posted', status: 'POSTED' };
  const falso = pluggyFalso({ itens: [ITEM], contas: [CORRENTE], paginas: { [CORRENTE.id]: [[postada]] } });
  const r = await sincronizarCom(db, falso);
  somenteLeitura(falso.chamadas);

  // Today's behavior: the edited row is deleted and the new row starts blank. E04 carries the edits over.
  assert.equal(r.removidasPendentes, 1);
  assert.equal(linha(db, 'transacoes', 'p1'), undefined);
  const nova = linha(db, 'transacoes', 'p1-posted');
  assert.deepEqual(
    { pessoa: nova.pessoa, categoria_manual: nova.categoria_manual, observacao: nova.observacao },
    { pessoa: null, categoria_manual: null, observacao: null },
  );
});

// Each failure: a seeded database, then a sync where one Pluggy call returns HTTP 500.
const FALHAS = [
  { id: 'E01-REQ-10a', chave: 'GET /v2/transactions', erro: 'GET /v2/transactions -> HTTP 500' },
  { id: 'E01-REQ-10b', chave: 'GET /v2/transactions?after=p1', erro: 'GET /v2/transactions -> HTTP 500' },
  { id: 'E01-REQ-10c', chave: 'POST /auth', erro: 'POST /auth -> HTTP 500' },
  { id: 'E01-REQ-10c', chave: 'GET /accounts', erro: 'GET /accounts -> HTTP 500' },
];

// Pluggy-owned values that must never be deleted or zeroed; `atualizado_em` may move.
const valoresDasContas = (db) =>
  instantaneo(db, 'contas').map(({ atualizado_em: _ignorado, ...resto }) => resto);

for (const { id, chave, erro } of FALHAS) {
  test(`${id}/e INV-14: HTTP 500 on ${chave} keeps stored data and records the failure`, async () => {
    const db = criarD1();
    assert.equal((await sincronizarCom(db, falsoCompleto())).ok, true);
    const transacoesAntes = instantaneo(db, 'transacoes');
    const contasAntes = valoresDasContas(db);
    const contasExatasAntes = instantaneo(db, 'contas');
    assert.ok(transacoesAntes.length > 0 && contasAntes.length > 0);

    const falso = falsoCompleto({ falhas: { [chave]: 500 } });
    const r = await sincronizarCom(db, falso);
    somenteLeitura(falso.chamadas);

    assert.equal(r.ok, false);
    assert.deepEqual(instantaneo(db, 'transacoes'), transacoesAntes);
    assert.deepEqual(valoresDasContas(db), contasAntes);
    if (chave === 'POST /auth' || chave === 'GET /accounts') {
      assert.deepEqual(instantaneo(db, 'contas'), contasExatasAntes);
    }

    // E01-REQ-10e: the failure is recorded, naming the call and the status.
    const ultima = ultimaSincronizacao(db);
    assert.equal(ultima.ok, 0);
    assert.ok(ultima.erro.includes(erro), `erro was: ${ultima.erro}`);
    assert.ok(ultima.fim);
  });
}

test('E01-REQ-10d INV-14: an empty successful response removes stored pending rows (known gap INV-14, fixed by E04)', async () => {
  const db = criarD1();
  const pendente = tx('p1', CORRENTE, -30, { status: 'PENDING' });
  const postada = tx('t1', CORRENTE, -12.34);
  await sincronizarCom(db, pluggyFalso({ itens: [ITEM], contas: [CORRENTE], paginas: { [CORRENTE.id]: [[pendente, postada]] } }));

  const vazio = pluggyFalso({ itens: [ITEM], contas: [CORRENTE], paginas: { [CORRENTE.id]: [[]] } });
  const r = await sincronizarCom(db, vazio);
  somenteLeitura(vazio.chamadas);

  // Today's behavior: an empty 200 is trusted and the pending row is deleted. E04 keeps it.
  assert.equal(r.ok, true);
  assert.equal(r.removidasPendentes, 1);
  assert.deepEqual(instantaneo(db, 'transacoes').map((t) => t.id), ['t1']);
});

test('E01-REQ-08 INV-7: an expired authorization skips the item without reading its accounts', async () => {
  const db = criarD1();
  const vencido = { ...ITEM, error: { code: 'USER_AUTHORIZATION_EXPIRED' } };
  const falso = pluggyFalso({ itens: [vencido], contas: [CORRENTE] });
  const r = await sincronizarCom(db, falso);

  assert.equal(r.ok, true);
  assert.ok(r.itens[0].aviso);
  assert.deepEqual(rotas(falso.chamadas), ['POST /auth', `GET /items/${ITEM.id}`]);
  somenteLeitura(falso.chamadas);
});

test('E01-REQ-10e: a sync with no configured item records the failure without calling Pluggy', async () => {
  const db = criarD1();
  const falso = falsoCompleto();
  const r = await sincronizar({ DB: db, PLUGGY_ITEM_IDS: ' , ' }, { fetchImpl: falso.fetchImpl, agora: AGORA });

  assert.equal(r.ok, false);
  assert.equal(falso.chamadas.length, 0);
  assert.equal(ultimaSincronizacao(db).ok, 0);
  assert.match(ultimaSincronizacao(db).erro, /PLUGGY_ITEM_IDS/);
});
