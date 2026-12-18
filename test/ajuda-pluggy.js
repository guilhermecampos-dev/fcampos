// Test helper: a recording fake of the Pluggy API, passed to the client as `fetchImpl`.
// Synthetic data only; no request leaves the process.
//
//   const { fetchImpl, chamadas } = pluggyFalso({ itens, contas, paginas, falhas });
//
// - itens:   Pluggy items, served by `GET /items/:id`.
// - contas:  Pluggy accounts, each with `itemId`; `GET /accounts?itemId=` returns that item's.
// - paginas: { [accountId]: [[tx, ...], [tx, ...]] }; page N links to page N+1 with `after=pN`.
// - falhas:  { 'METHOD /path': status } or { 'METHOD /path?param=value': status }; a key with a
//            query matches when every one of its parameters is in the request.
// Each request is recorded in `chamadas` as { metodo, caminho, busca } (busca: URLSearchParams).
import assert from 'node:assert/strict';

const BASE = 'https://api.pluggy.ai';

const resposta = (status, corpo) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json' } });

function falhaPara(falhas, metodo, caminho, busca) {
  for (const [chave, status] of Object.entries(falhas)) {
    const [metodoChave, alvo] = chave.split(' ');
    const [caminhoChave, consulta = ''] = alvo.split('?');
    if (metodoChave !== metodo || caminhoChave !== caminho) continue;
    const exigidos = [...new URLSearchParams(consulta)];
    if (exigidos.every(([k, v]) => busca.get(k) === v)) return status;
  }
  return null;
}

export function pluggyFalso({ itens = [], contas = [], paginas = {}, falhas = {} } = {}) {
  const chamadas = [];

  async function fetchImpl(url, { method = 'GET' } = {}) {
    const u = new URL(url);
    assert.equal(u.origin, BASE, `unexpected host ${u.origin}`);
    const metodo = method.toUpperCase();
    const caminho = u.pathname;
    const busca = u.searchParams;
    chamadas.push({ metodo, caminho, busca });

    const status = falhaPara(falhas, metodo, caminho, busca);
    if (status) return resposta(status, { code: status, message: 'synthetic failure' });

    if (metodo === 'POST' && caminho === '/auth') return resposta(200, { apiKey: 'chave-sintetica' });
    if (metodo !== 'GET') return resposta(405, { message: 'not allowed' });

    const item = caminho.match(/^\/items\/([^/]+)$/);
    if (item) {
      const encontrado = itens.find((i) => i.id === decodeURIComponent(item[1]));
      return encontrado ? resposta(200, encontrado) : resposta(404, { message: 'item not found' });
    }
    if (caminho === '/accounts') {
      return resposta(200, { results: contas.filter((c) => c.itemId === busca.get('itemId')) });
    }
    if (caminho === '/v2/transactions') {
      const lista = paginas[busca.get('accountId')] || [[]];
      const n = busca.get('after') ? Number(busca.get('after').slice(1)) : 0;
      const proxima = n + 1 < lista.length ? `/v2/transactions?after=p${n + 1}` : null;
      return resposta(200, { results: lista[n] || [], next: proxima });
    }
    return resposta(404, { message: 'route not found' });
  }

  return { fetchImpl, chamadas };
}

/** INV-7: every recorded request is a read — `POST /auth` or a `GET`. */
export function somenteLeitura(chamadas) {
  assert.ok(chamadas.length > 0, 'no request recorded');
  for (const { metodo, caminho } of chamadas) {
    const permitido = metodo === 'GET' || (metodo === 'POST' && caminho === '/auth');
    assert.ok(permitido, `INV-7: ${metodo} ${caminho} is not a read`);
  }
}

/** Requests as 'METHOD /path' strings, for exact-sequence assertions. */
export const rotas = (chamadas) => chamadas.map(({ metodo, caminho }) => `${metodo} ${caminho}`);
