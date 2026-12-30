// Tries out Meu Pluggy's personal API.
// Fetches items, accounts and transactions and shows what the API really delivers,
// so that FCampos is designed on top of real data.
//
// Usage:  npm run try-pluggy           (summary)
//         npm run try-pluggy:details   (summary + latest transactions)
//
// Read-only: changes nothing at Pluggy or at the banks. The terminal output is in Portuguese.

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DETAILS = process.argv.includes('--details');

// ---------- Configuration ----------

const envFile = join(ROOT, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const BASE = (process.env.PLUGGY_BASE_URL || 'https://api.pluggy.ai').replace(/\/$/, '');
const CLIENT_ID = process.env.PLUGGY_CLIENT_ID?.trim();
const CLIENT_SECRET = process.env.PLUGGY_CLIENT_SECRET?.trim();
const ITEM_IDS = (process.env.PLUGGY_ITEM_IDS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const DAYS = Number(process.env.PLUGGY_DAYS || 90);

const missing = [];
if (!CLIENT_ID) missing.push('PLUGGY_CLIENT_ID');
if (!CLIENT_SECRET) missing.push('PLUGGY_CLIENT_SECRET');
if (ITEM_IDS.length === 0) missing.push('PLUGGY_ITEM_IDS');
if (missing.length) {
  console.error(
    `Faltam no .env: ${missing.join(', ')}\n` +
      (existsSync(envFile) ? '' : 'Não achei o arquivo .env. Copie o .env.example para .env e preencha.\n') +
      'Veja o passo a passo no README.md.',
  );
  process.exit(1);
}

// ---------- API ----------

let apiKey;

async function request(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers['X-API-KEY'] = apiKey;
  for (let attempt = 1; ; attempt++) {
    const resp = await fetch(BASE + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (resp.status === 429 && attempt <= 2) {
      const wait = Number(resp.headers.get('retry-after') || 60);
      console.log(`  Limite de requisições atingido, aguardando ${wait}s...`);
      await new Promise((r) => setTimeout(r, wait * 1000));
      continue;
    }
    const text = await resp.text();
    let json;
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      json = { bruto: text.slice(0, 300) };
    }
    if (!resp.ok) {
      const error = new Error(`${method} ${path.split('?')[0]} -> HTTP ${resp.status}`);
      error.status = resp.status;
      error.detail = json;
      throw error;
    }
    return json;
  }
}

async function authenticate() {
  try {
    const r = await request('/auth', { method: 'POST', body: { clientId: CLIENT_ID, clientSecret: CLIENT_SECRET } });
    apiKey = r.apiKey;
    if (!apiKey) throw new Error('A resposta de /auth não trouxe apiKey.');
  } catch (e) {
    const code = e.detail?.codeDescription;
    if (code === 'CLIENT_SECRET_EXPIRED') {
      console.error('O CLIENT_SECRET expirou (vale 180 dias). Gere um novo no painel da Pluggy e atualize o .env.');
    } else if (e.status === 401 || e.status === 403) {
      console.error('A Pluggy recusou o CLIENT_ID/CLIENT_SECRET. Confira os valores no .env.');
    } else {
      console.error('Falha ao autenticar:', e.message, e.detail ?? '');
    }
    process.exit(1);
  }
}

async function accountTransactions(accountId, dateFrom) {
  // The cursor comes in `next` ("?accountId=...&after=..."). We repeat our own filters
  // and change only `after`, so that dateFrom is not lost between pages.
  const all = [];
  let after = null;
  for (let page = 0; page < 100; page++) {
    const params = new URLSearchParams({ accountId, dateFrom });
    if (after) params.set('after', after);
    const r = await request(`/v2/transactions?${params}`);
    all.push(...(r.results || []));
    if (!r.next) break;
    const nextCursor = new URLSearchParams(r.next.slice(r.next.indexOf('?') + 1)).get('after');
    if (!nextCursor || nextCursor === after) break;
    after = nextCursor;
  }
  return all;
}

// ---------- Analysis ----------

const brl = (v) =>
  typeof v === 'number' ? v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '—';
const pct = (n, total) => (total ? `${Math.round((100 * n) / total)}%` : '—');
const day = (iso) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '—');
const mask = (num) => (num ? `final ${String(num).replace(/\D/g, '').slice(-4) || String(num).slice(-4)}` : null);

function normalize(description = '') {
  return description
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\d+\/\d+/g, ' ') // installments such as 3/12
    .replace(/[^a-z ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Same description in 2+ different months, with similar amounts (±15%).
function recurring(transactions) {
  const groups = new Map();
  for (const t of transactions) {
    if (typeof t.amount !== 'number' || !t.date) continue;
    const key = normalize(t.description);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(t);
  }
  const found = [];
  for (const list of groups.values()) {
    const months = new Set(list.map((t) => t.date.slice(0, 7)));
    if (months.size < 2) continue;
    const amounts = list.map((t) => Math.abs(t.amount)).sort((a, b) => a - b);
    const median = amounts[Math.floor(amounts.length / 2)];
    const similar = amounts.filter((v) => Math.abs(v - median) <= median * 0.15).length;
    if (similar < 2) continue;
    const latest = list.reduce((a, b) => (a.date > b.date ? a : b));
    const varied = amounts[amounts.length - 1] - amounts[0] > median * 0.02;
    found.push({ description: latest.description, months: months.size, amount: median, latest: latest.date, varied });
  }
  return found.sort((a, b) => b.amount - a.amount);
}

function summarize(transactions) {
  const total = transactions.length;
  const count = (f) => transactions.filter(f).length;
  const cardEndings = new Set(
    transactions.map((t) => mask(t.creditCardMetadata?.cardNumber)).filter(Boolean),
  );
  const operations = {};
  for (const t of transactions) {
    const op = t.operationType || '(sem tipo)';
    operations[op] = (operations[op] || 0) + 1;
  }
  return {
    total,
    pending: count((t) => t.status === 'PENDING'),
    withCategory: count((t) => t.category),
    withMerchant: count((t) => t.merchant?.name),
    withPayer: count((t) => t.paymentData?.payer?.name),
    withReceiver: count((t) => t.paymentData?.receiver?.name),
    withCardData: count((t) => t.creditCardMetadata),
    cardEndings: [...cardEndings],
    operations,
  };
}

// ---------- Run ----------

const dateFrom = new Date(Date.now() - DAYS * 864e5).toISOString().slice(0, 10);
const outputDir = join(ROOT, 'data', new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-'));

console.log(`FCampos · teste do Meu Pluggy · desde ${day(dateFrom + 'T12:00:00Z')} (${DAYS} dias)\n`);
await authenticate();
console.log('Autenticado na Pluggy.\n');
mkdirSync(outputDir, { recursive: true });

for (const itemId of ITEM_IDS) {
  console.log('═'.repeat(70));
  let item;
  try {
    item = await request(`/items/${encodeURIComponent(itemId)}`);
  } catch (e) {
    console.log(`Item ${itemId}: não consegui ler (${e.message}).`);
    if (e.status === 404) console.log('  Confira o ID no painel (Aplicações -> Demo -> Itens Conectados).');
    continue;
  }
  console.log(`Item ${itemId}`);
  console.log(`  Conector: ${item.connector?.name ?? '—'} (${item.connector?.type ?? '—'})`);
  console.log(`  Status: ${item.status} / ${item.executionStatus ?? '—'}`);
  console.log(`  Última atualização: ${day(item.lastUpdatedAt)} · consentimento até: ${day(item.consentExpiresAt)}`);
  if (item.error) console.log(`  Erro: ${item.error.code ?? ''} ${item.error.message ?? ''}`);
  if (item.error?.code === 'USER_AUTHORIZATION_EXPIRED') {
    console.log('  A autorização no Meu Pluggy venceu. Reconecte e confira se o ID do item mudou.');
  }

  let accounts;
  try {
    accounts = (await request(`/accounts?itemId=${encodeURIComponent(itemId)}`)).results || [];
  } catch (e) {
    console.log(`  Não consegui listar as contas (${e.message}).`);
    continue;
  }
  const saved = { item, accounts: [] };
  console.log(`  Contas: ${accounts.length}`);

  for (const account of accounts) {
    console.log(`\n  ▸ ${account.name ?? account.marketingName ?? 'Conta'} · ${account.type}/${account.subtype ?? '—'} · saldo ${brl(account.balance)}`);
    let transactions;
    try {
      transactions = await accountTransactions(account.id, dateFrom);
    } catch (e) {
      console.log(`    Não consegui buscar as transações (${e.message}). Detalhe: ${JSON.stringify(e.detail ?? {})}`);
      saved.accounts.push({ account, error: { message: e.message, detail: e.detail } });
      continue;
    }
    saved.accounts.push({ account, transactions });
    const c = summarize(transactions);
    console.log(`    Transações: ${c.total} (pendentes: ${c.pending})`);
    if (!c.total) continue;
    console.log(`    Com categoria da Pluggy: ${pct(c.withCategory, c.total)} · com estabelecimento: ${pct(c.withMerchant, c.total)}`);
    console.log(`    Pix/TED com nome do pagador: ${pct(c.withPayer, c.total)} · do recebedor: ${pct(c.withReceiver, c.total)}`);
    if (c.withCardData) {
      console.log(
        `    Com dados de cartão: ${pct(c.withCardData, c.total)} · cartões distintos: ${
          c.cardEndings.length ? c.cardEndings.join(', ') : 'não informado'
        }`,
      );
    }
    console.log(`    Tipos de operação: ${Object.entries(c.operations).map(([k, v]) => `${k} ${v}`).join(' · ')}`);

    const rec = recurring(transactions);
    if (rec.length) {
      console.log(`    Possíveis assinaturas/recorrências (${rec.length}):`);
      for (const r of rec.slice(0, 15)) {
        console.log(`      - ${r.description} · ~${brl(r.amount)} · ${r.months} meses · última ${day(r.latest)}${r.varied ? ' · valor variou' : ''}`);
      }
    }

    if (DETAILS) {
      console.log('    Últimas transações:');
      const latestTransactions = [...transactions].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 20);
      for (const t of latestTransactions) {
        const extra = [
          t.category,
          t.paymentData?.payer?.name && `de ${t.paymentData.payer.name}`,
          t.paymentData?.receiver?.name && `para ${t.paymentData.receiver.name}`,
          mask(t.creditCardMetadata?.cardNumber),
          t.creditCardMetadata?.totalInstallments > 1 &&
            `parcela ${t.creditCardMetadata.installmentNumber}/${t.creditCardMetadata.totalInstallments}`,
        ]
          .filter(Boolean)
          .join(' · ');
        console.log(`      ${day(t.date)}  ${t.type?.padEnd(6) ?? ''} ${brl(t.amount).padStart(13)}  ${t.description}${extra ? `  [${extra}]` : ''}`);
      }
    }
  }

  writeFileSync(join(outputDir, `item-${itemId}.json`), JSON.stringify(saved, null, 2));
}

console.log('\n' + '═'.repeat(70));
console.log(`Dados brutos salvos em ${outputDir} (pasta fora do git).`);
