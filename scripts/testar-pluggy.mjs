// Teste da API pessoal do Meu Pluggy.
// Busca itens, contas e transações e mostra o que a API realmente entrega,
// para desenharmos o FCampos em cima de dados reais.
//
// Uso:  npm run testar-pluggy            (resumo)
//       npm run testar-pluggy:detalhes   (resumo + últimas transações)
//
// Somente leitura: não altera nada na Pluggy nem nos bancos.

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const DETALHES = process.argv.includes('--detalhes');

// ---------- Configuração ----------

const arquivoEnv = join(RAIZ, '.env');
if (existsSync(arquivoEnv)) process.loadEnvFile(arquivoEnv);

const BASE = (process.env.PLUGGY_BASE_URL || 'https://api.pluggy.ai').replace(/\/$/, '');
const CLIENT_ID = process.env.PLUGGY_CLIENT_ID?.trim();
const CLIENT_SECRET = process.env.PLUGGY_CLIENT_SECRET?.trim();
const ITEM_IDS = (process.env.PLUGGY_ITEM_IDS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const DIAS = Number(process.env.PLUGGY_DIAS || 90);

const faltando = [];
if (!CLIENT_ID) faltando.push('PLUGGY_CLIENT_ID');
if (!CLIENT_SECRET) faltando.push('PLUGGY_CLIENT_SECRET');
if (ITEM_IDS.length === 0) faltando.push('PLUGGY_ITEM_IDS');
if (faltando.length) {
  console.error(
    `Faltam no .env: ${faltando.join(', ')}\n` +
      (existsSync(arquivoEnv) ? '' : 'Não achei o arquivo .env. Copie o .env.example para .env e preencha.\n') +
      'Veja o passo a passo no README.md.',
  );
  process.exit(1);
}

// ---------- API ----------

let apiKey;

async function chamar(caminho, { metodo = 'GET', corpo } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers['X-API-KEY'] = apiKey;
  for (let tentativa = 1; ; tentativa++) {
    const resp = await fetch(BASE + caminho, {
      method: metodo,
      headers,
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    if (resp.status === 429 && tentativa <= 2) {
      const espera = Number(resp.headers.get('retry-after') || 60);
      console.log(`  Limite de requisições atingido, aguardando ${espera}s...`);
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
      const erro = new Error(`${metodo} ${caminho.split('?')[0]} -> HTTP ${resp.status}`);
      erro.status = resp.status;
      erro.detalhe = json;
      throw erro;
    }
    return json;
  }
}

async function autenticar() {
  try {
    const r = await chamar('/auth', { metodo: 'POST', corpo: { clientId: CLIENT_ID, clientSecret: CLIENT_SECRET } });
    apiKey = r.apiKey;
    if (!apiKey) throw new Error('A resposta de /auth não trouxe apiKey.');
  } catch (e) {
    const cod = e.detalhe?.codeDescription;
    if (cod === 'CLIENT_SECRET_EXPIRED') {
      console.error('O CLIENT_SECRET expirou (vale 180 dias). Gere um novo no painel da Pluggy e atualize o .env.');
    } else if (e.status === 401 || e.status === 403) {
      console.error('A Pluggy recusou o CLIENT_ID/CLIENT_SECRET. Confira os valores no .env.');
    } else {
      console.error('Falha ao autenticar:', e.message, e.detalhe ?? '');
    }
    process.exit(1);
  }
}

async function transacoesDaConta(accountId, dataDe) {
  // O cursor vem em `next` ("?accountId=...&after=..."). Repetimos nossos próprios
  // filtros e só trocamos o `after`, para não perder o dateFrom entre páginas.
  const todas = [];
  let after = null;
  for (let pagina = 0; pagina < 100; pagina++) {
    const params = new URLSearchParams({ accountId, dateFrom: dataDe });
    if (after) params.set('after', after);
    const r = await chamar(`/v2/transactions?${params}`);
    todas.push(...(r.results || []));
    if (!r.next) break;
    const proximo = new URLSearchParams(r.next.slice(r.next.indexOf('?') + 1)).get('after');
    if (!proximo || proximo === after) break;
    after = proximo;
  }
  return todas;
}

// ---------- Análise ----------

const brl = (v) =>
  typeof v === 'number' ? v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '—';
const pct = (n, total) => (total ? `${Math.round((100 * n) / total)}%` : '—');
const dia = (iso) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '—');
const mascarar = (num) => (num ? `final ${String(num).replace(/\D/g, '').slice(-4) || String(num).slice(-4)}` : null);

function normalizar(descricao = '') {
  return descricao
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\d+\/\d+/g, ' ') // parcelas tipo 3/12
    .replace(/[^a-z ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Mesma descrição em 2+ meses diferentes, com valores parecidos (±15%).
function recorrentes(transacoes) {
  const grupos = new Map();
  for (const t of transacoes) {
    if (typeof t.amount !== 'number' || !t.date) continue;
    const chave = normalizar(t.description);
    if (!chave) continue;
    if (!grupos.has(chave)) grupos.set(chave, []);
    grupos.get(chave).push(t);
  }
  const achados = [];
  for (const lista of grupos.values()) {
    const meses = new Set(lista.map((t) => t.date.slice(0, 7)));
    if (meses.size < 2) continue;
    const valores = lista.map((t) => Math.abs(t.amount)).sort((a, b) => a - b);
    const mediana = valores[Math.floor(valores.length / 2)];
    const parecidos = valores.filter((v) => Math.abs(v - mediana) <= mediana * 0.15).length;
    if (parecidos < 2) continue;
    const ultima = lista.reduce((a, b) => (a.date > b.date ? a : b));
    const variou = valores[valores.length - 1] - valores[0] > mediana * 0.02;
    achados.push({ descricao: ultima.description, meses: meses.size, valor: mediana, ultima: ultima.date, variou });
  }
  return achados.sort((a, b) => b.valor - a.valor);
}

function cobertura(transacoes) {
  const total = transacoes.length;
  const conta = (f) => transacoes.filter(f).length;
  const finaisCartao = new Set(
    transacoes.map((t) => mascarar(t.creditCardMetadata?.cardNumber)).filter(Boolean),
  );
  const operacoes = {};
  for (const t of transacoes) {
    const op = t.operationType || '(sem tipo)';
    operacoes[op] = (operacoes[op] || 0) + 1;
  }
  return {
    total,
    pendentes: conta((t) => t.status === 'PENDING'),
    comCategoria: conta((t) => t.category),
    comMerchant: conta((t) => t.merchant?.name),
    comPagador: conta((t) => t.paymentData?.payer?.name),
    comRecebedor: conta((t) => t.paymentData?.receiver?.name),
    comDadosCartao: conta((t) => t.creditCardMetadata),
    finaisCartao: [...finaisCartao],
    operacoes,
  };
}

// ---------- Execução ----------

const dataDe = new Date(Date.now() - DIAS * 864e5).toISOString().slice(0, 10);
const pastaSaida = join(RAIZ, 'data', new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-'));

console.log(`FCampos · teste do Meu Pluggy · desde ${dia(dataDe + 'T12:00:00Z')} (${DIAS} dias)\n`);
await autenticar();
console.log('Autenticado na Pluggy.\n');
mkdirSync(pastaSaida, { recursive: true });

for (const itemId of ITEM_IDS) {
  console.log('═'.repeat(70));
  let item;
  try {
    item = await chamar(`/items/${encodeURIComponent(itemId)}`);
  } catch (e) {
    console.log(`Item ${itemId}: não consegui ler (${e.message}).`);
    if (e.status === 404) console.log('  Confira o ID no painel (Aplicações -> Demo -> Itens Conectados).');
    continue;
  }
  console.log(`Item ${itemId}`);
  console.log(`  Conector: ${item.connector?.name ?? '—'} (${item.connector?.type ?? '—'})`);
  console.log(`  Status: ${item.status} / ${item.executionStatus ?? '—'}`);
  console.log(`  Última atualização: ${dia(item.lastUpdatedAt)} · consentimento até: ${dia(item.consentExpiresAt)}`);
  if (item.error) console.log(`  Erro: ${item.error.code ?? ''} ${item.error.message ?? ''}`);
  if (item.error?.code === 'USER_AUTHORIZATION_EXPIRED') {
    console.log('  A autorização no Meu Pluggy venceu. Reconecte e confira se o ID do item mudou.');
  }

  let contas;
  try {
    contas = (await chamar(`/accounts?itemId=${encodeURIComponent(itemId)}`)).results || [];
  } catch (e) {
    console.log(`  Não consegui listar as contas (${e.message}).`);
    continue;
  }
  const salvo = { item, contas: [] };
  console.log(`  Contas: ${contas.length}`);

  for (const conta of contas) {
    console.log(`\n  ▸ ${conta.name ?? conta.marketingName ?? 'Conta'} · ${conta.type}/${conta.subtype ?? '—'} · saldo ${brl(conta.balance)}`);
    let transacoes;
    try {
      transacoes = await transacoesDaConta(conta.id, dataDe);
    } catch (e) {
      console.log(`    Não consegui buscar as transações (${e.message}). Detalhe: ${JSON.stringify(e.detalhe ?? {})}`);
      salvo.contas.push({ conta, erro: { mensagem: e.message, detalhe: e.detalhe } });
      continue;
    }
    salvo.contas.push({ conta, transacoes });
    const c = cobertura(transacoes);
    console.log(`    Transações: ${c.total} (pendentes: ${c.pendentes})`);
    if (!c.total) continue;
    console.log(`    Com categoria da Pluggy: ${pct(c.comCategoria, c.total)} · com estabelecimento: ${pct(c.comMerchant, c.total)}`);
    console.log(`    Pix/TED com nome do pagador: ${pct(c.comPagador, c.total)} · do recebedor: ${pct(c.comRecebedor, c.total)}`);
    if (c.comDadosCartao) {
      console.log(
        `    Com dados de cartão: ${pct(c.comDadosCartao, c.total)} · cartões distintos: ${
          c.finaisCartao.length ? c.finaisCartao.join(', ') : 'não informado'
        }`,
      );
    }
    console.log(`    Tipos de operação: ${Object.entries(c.operacoes).map(([k, v]) => `${k} ${v}`).join(' · ')}`);

    const rec = recorrentes(transacoes);
    if (rec.length) {
      console.log(`    Possíveis assinaturas/recorrências (${rec.length}):`);
      for (const r of rec.slice(0, 15)) {
        console.log(`      - ${r.descricao} · ~${brl(r.valor)} · ${r.meses} meses · última ${dia(r.ultima)}${r.variou ? ' · valor variou' : ''}`);
      }
    }

    if (DETALHES) {
      console.log('    Últimas transações:');
      const ultimas = [...transacoes].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 20);
      for (const t of ultimas) {
        const extra = [
          t.category,
          t.paymentData?.payer?.name && `de ${t.paymentData.payer.name}`,
          t.paymentData?.receiver?.name && `para ${t.paymentData.receiver.name}`,
          mascarar(t.creditCardMetadata?.cardNumber),
          t.creditCardMetadata?.totalInstallments > 1 &&
            `parcela ${t.creditCardMetadata.installmentNumber}/${t.creditCardMetadata.totalInstallments}`,
        ]
          .filter(Boolean)
          .join(' · ');
        console.log(`      ${dia(t.date)}  ${t.type?.padEnd(6) ?? ''} ${brl(t.amount).padStart(13)}  ${t.description}${extra ? `  [${extra}]` : ''}`);
      }
    }
  }

  writeFileSync(join(pastaSaida, `item-${itemId}.json`), JSON.stringify(salvo, null, 2));
}

console.log('\n' + '═'.repeat(70));
console.log(`Dados brutos salvos em ${pastaSaida} (pasta fora do git).`);
