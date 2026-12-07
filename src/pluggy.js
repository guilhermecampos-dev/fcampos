// Cliente mínimo da API da Pluggy (somente leitura).
// Docs: https://docs.pluggy.ai/pt/docs/guides/meu-pluggy-personal-use

const BASE_PADRAO = 'https://api.pluggy.ai';

export class ErroPluggy extends Error {
  constructor(mensagem, status, detalhe) {
    super(mensagem);
    this.status = status;
    this.detalhe = detalhe;
  }
}

export class Pluggy {
  constructor({ clientId, clientSecret, base = BASE_PADRAO, fetchImpl }) {
    if (!clientId || !clientSecret) throw new Error('Faltam PLUGGY_CLIENT_ID e/ou PLUGGY_CLIENT_SECRET.');
    this.clientId = clientId;
    this.clientSecret = clientSecret;
    this.base = base.replace(/\/$/, '');
    // No Workers, guardar `fetch` num objeto e chamar como método dá "Illegal invocation".
    this.fetch = fetchImpl || ((...args) => fetch(...args));
    this.apiKey = null; // vale 2 h; cada execução pede uma nova
  }

  async #chamar(caminho, { metodo = 'GET', corpo } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (this.apiKey) headers['X-API-KEY'] = this.apiKey;
    for (let tentativa = 1; ; tentativa++) {
      const resp = await this.fetch(this.base + caminho, {
        method: metodo,
        headers,
        body: corpo ? JSON.stringify(corpo) : undefined,
      });
      if (resp.status === 429 && tentativa <= 2) {
        const espera = Math.min(Number(resp.headers.get('retry-after') || 60), 60);
        await new Promise((r) => setTimeout(r, espera * 1000));
        continue;
      }
      const texto = await resp.text();
      let json;
      try {
        json = texto ? JSON.parse(texto) : {};
      } catch {
        json = { bruto: texto.slice(0, 300) };
      }
      if (!resp.ok) {
        throw new ErroPluggy(`${metodo} ${caminho.split('?')[0]} -> HTTP ${resp.status}`, resp.status, json);
      }
      return json;
    }
  }

  async autenticar() {
    try {
      const r = await this.#chamar('/auth', {
        metodo: 'POST',
        corpo: { clientId: this.clientId, clientSecret: this.clientSecret },
      });
      if (!r.apiKey) throw new ErroPluggy('A resposta de /auth não trouxe apiKey.', 500, r);
      this.apiKey = r.apiKey;
    } catch (e) {
      if (e.detalhe?.codeDescription === 'CLIENT_SECRET_EXPIRED') {
        throw new ErroPluggy('O CLIENT_SECRET da Pluggy expirou (vale 180 dias). Gere outro no painel.', 401, e.detalhe);
      }
      throw e;
    }
  }

  item(id) {
    return this.#chamar(`/items/${encodeURIComponent(id)}`);
  }

  async contas(itemId) {
    const r = await this.#chamar(`/accounts?itemId=${encodeURIComponent(itemId)}`);
    return r.results || [];
  }

  // v2, paginação por cursor. Repetimos nossos filtros a cada página e só trocamos o `after`.
  async transacoes(accountId, { dateFrom } = {}) {
    const todas = [];
    let after = null;
    for (let pagina = 0; pagina < 200; pagina++) {
      const params = new URLSearchParams({ accountId });
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (after) params.set('after', after);
      const r = await this.#chamar(`/v2/transactions?${params}`);
      todas.push(...(r.results || []));
      if (!r.next) break;
      const proximo = new URLSearchParams(r.next.slice(r.next.indexOf('?') + 1)).get('after');
      if (!proximo || proximo === after) break;
      after = proximo;
    }
    return todas;
  }
}
