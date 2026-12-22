import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Pluggy, ErroPluggy } from '../src/pluggy.js';
import { pluggyFalso, somenteLeitura, rotas } from './ajuda-pluggy.js';

// Pluggy client error paths, against a fake `fetchImpl`. Synthetic data only.

const CREDENCIAIS = { clientId: 'cliente-sintetico', clientSecret: 'segredo-sintetico' };

// A fetchImpl that answers every request with one fixed response.
const respondendo = (status, texto) => async () => new Response(texto, { status });

test('Pluggy client: a non-2xx response raises ErroPluggy with the status and the call', async () => {
  const falso = pluggyFalso({ falhas: { 'GET /accounts': 503 } });
  const p = new Pluggy({ ...CREDENCIAIS, fetchImpl: falso.fetchImpl });
  await p.autenticar();
  await assert.rejects(p.contas('item-x'), (e) => {
    assert.ok(e instanceof ErroPluggy);
    assert.equal(e.status, 503);
    assert.equal(e.message, 'GET /accounts -> HTTP 503');
    assert.equal(e.detalhe.code, 503);
    return true;
  });
  somenteLeitura(falso.chamadas);
});

test('Pluggy client: an expired client secret says so', async () => {
  const p = new Pluggy({
    ...CREDENCIAIS,
    fetchImpl: respondendo(401, JSON.stringify({ codeDescription: 'CLIENT_SECRET_EXPIRED' })),
  });
  await assert.rejects(p.autenticar(), (e) => {
    assert.ok(e instanceof ErroPluggy);
    assert.equal(e.status, 401);
    assert.match(e.message, /CLIENT_SECRET.*expirou/);
    return true;
  });
});

test('Pluggy client: an /auth response without apiKey is an error', async () => {
  const p = new Pluggy({ ...CREDENCIAIS, fetchImpl: respondendo(200, '{}') });
  await assert.rejects(p.autenticar(), (e) => e instanceof ErroPluggy && /apiKey/.test(e.message));
  assert.equal(p.apiKey, null);
});

test('Pluggy client: a non-JSON error body is kept, truncated, in the error detail', async () => {
  const p = new Pluggy({ ...CREDENCIAIS, fetchImpl: respondendo(502, '<html>gateway</html>'.repeat(30)) });
  await assert.rejects(p.item('item-x'), (e) => {
    assert.equal(e.status, 502);
    assert.equal(e.message, 'GET /items/item-x -> HTTP 502');
    assert.equal(e.detalhe.bruto.length, 300);
    return true;
  });
});

test('Pluggy client: missing credentials fail before any request', () => {
  assert.throws(() => new Pluggy({ clientId: 'cliente-sintetico' }), /PLUGGY_CLIENT_SECRET/);
});

test('E01-REQ-08a INV-7: the client sends the key on reads and stops when the cursor repeats', async () => {
  const vistos = [];
  const falso = pluggyFalso();
  const fetchImpl = async (url, opcoes) => {
    vistos.push(opcoes.headers['X-API-KEY'] ?? null);
    if (url.includes('/v2/transactions')) {
      // The same cursor again would loop forever; the client must stop.
      falso.chamadas.push({ metodo: (opcoes.method ?? 'GET').toUpperCase(), caminho: '/v2/transactions', busca: new URL(url).searchParams });
      return new Response(JSON.stringify({ results: [{ id: 'x' }], next: '/v2/transactions?after=igual' }));
    }
    return falso.fetchImpl(url, opcoes);
  };
  const p = new Pluggy({ ...CREDENCIAIS, fetchImpl });
  await p.autenticar();
  const lista = await p.transacoes('conta-x');

  assert.equal(lista.length, 2);
  assert.deepEqual(rotas(falso.chamadas), ['POST /auth', 'GET /v2/transactions', 'GET /v2/transactions']);
  assert.deepEqual(vistos, [null, 'chave-sintetica', 'chave-sintetica']);
  somenteLeitura(falso.chamadas);
});
