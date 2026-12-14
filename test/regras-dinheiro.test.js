import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classificar, paraCentavos } from '../src/classificar.js';

// Money-rule invariants (INV-1, INV-3, INV-4, INV-17), with synthetic transactions only.
// `natureza` is what the API sums on (src/index.js): income = `receita`,
// spending = `gasto` minus `estorno`; everything else is neither.

const CONTA = { id: 'conta', type: 'BANK' };
const C6 = { id: 'c6', type: 'BANK' };
const CARTAO = { id: 'cartao', type: 'CREDIT' };
const tx = (extra) => ({ id: 'x', accountId: 'conta', date: '2026-12-04T15:00:00.000Z', status: 'POSTED', ...extra });

// Same sums as the monthly totals query in src/index.js.
function totais(linhas) {
  const soma = (natureza, sinal) =>
    linhas.filter((l) => l.natureza === natureza).reduce((total, l) => total + sinal * l.valor_centavos, 0);
  return { entradas: soma('receita', 1), gastos: soma('gasto', -1) - soma('estorno', 1) };
}

test('E01-REQ-07a INV-1: decimal amounts become integer cents without rounding error', () => {
  assert.equal(paraCentavos(0.1 + 0.2), 30);
  assert.equal(paraCentavos(19.99), 1999);
  assert.equal(paraCentavos(-1025.34), -102534);

  const linhas = [
    classificar(tx({ amount: 0.1 + 0.2, description: 'Pix recebido' }), CONTA),
    classificar(tx({ amount: 19.99, description: 'Pix recebido' }), CONTA),
    classificar(tx({ amount: -1025.34, description: 'Compra' }), CONTA),
    classificar(tx({ amount: 103.81, description: 'MERCADOLIVRE*MERC', categoryId: '08020000' }), CARTAO),
  ];
  assert.deepEqual(linhas.map((l) => l.valor_centavos), [30, 1999, -102534, -10381]);
  for (const l of linhas) assert.ok(Number.isInteger(l.valor_centavos), `${l.valor_centavos} is not an integer`);
});

test('E01-REQ-07a INV-1: NaN and non-numbers give null, never a fractional value', () => {
  assert.equal(paraCentavos(Number.NaN), null);
  assert.equal(paraCentavos('19.99'), null);
  assert.equal(paraCentavos(undefined), null);
  assert.equal(paraCentavos(null), null);
});

test('E01-REQ-07b INV-3: a bill payment is neither spending nor income, on checking and on card', () => {
  const naConta = classificar(tx({ amount: -1025.34, description: 'Pagamento de fatura', categoryId: '05100000' }), CONTA);
  const noCartao = classificar(
    tx({ amount: -1025.34, description: 'Pagamento recebido', categoryId: '05100000', operationType: 'PAGAMENTO_FATURA' }),
    CARTAO,
  );
  assert.equal(naConta.natureza, 'pagamento_fatura');
  assert.equal(noCartao.natureza, 'pagamento_fatura');
  assert.deepEqual(totais([naConta, noCartao]), { entradas: 0, gastos: 0 });
});

test('E01-REQ-07c INV-3: a transfer between own connected accounts is neither spending nor income', () => {
  const saida = classificar(tx({ amount: -500, description: 'Transferência enviada', categoryId: '04000000' }), CONTA);
  const entrada = classificar(tx({ accountId: 'c6', amount: 500, description: 'Transferência recebida', categoryId: '04000000' }), C6);
  assert.equal(saida.natureza, 'transferencia_interna');
  assert.equal(entrada.natureza, 'transferencia_interna');
  assert.deepEqual(totais([saida, entrada]), { entradas: 0, gastos: 0 });
});

test('E01-REQ-07d INV-4: a card refund (estorno) is positive and reduces spending', () => {
  const compra = classificar(tx({ amount: 50, description: 'Loja', categoryId: '08000000' }), CARTAO);
  const estorno = classificar(tx({ amount: -20, description: 'ESTORNO Loja', operationType: 'ESTORNO', categoryId: '08000000' }), CARTAO);
  assert.equal(estorno.natureza, 'estorno');
  assert.ok(estorno.valor_centavos > 0);
  assert.equal(totais([compra]).gastos, 5000);
  assert.equal(totais([compra, estorno]).gastos, 3000);
});

test('E01-REQ-07e INV-4: yields (rendimentos) stay out of income', () => {
  const porCategoria = classificar(tx({ amount: 1.01, description: 'Rend Pago Aplic', categoryId: '03060000' }), CONTA);
  const porDescricao = classificar(tx({ amount: 0.37, description: 'Rendimento' }), CONTA);
  assert.equal(porCategoria.natureza, 'rendimento');
  assert.equal(porDescricao.natureza, 'rendimento');
  assert.equal(totais([porCategoria, porDescricao]).entradas, 0);
});

test('E01-REQ-07f INV-17: a Pix into C6 from the other partner\'s CPF counts as income', () => {
  const l = classificar(
    tx({
      accountId: 'c6',
      amount: 500,
      description: 'Pix recebido Parceira Sintetica',
      categoryId: '05070000',
      operationType: 'PIX',
      // Synthetic sender: the other partner, with an obviously fake CPF.
      paymentData: { payer: { name: 'Parceira Sintetica', documentNumber: { type: 'CPF', value: '00000000191' } } },
    }),
    C6,
  );
  assert.equal(l.natureza, 'receita');
  assert.equal(totais([l]).entradas, 50000);
});

test('E01-REQ-07g INV-17: same-person deposit Inter to C6 stays transferencia_interna (known gap INV-17, fixed by E04)', () => {
  // Today's (wrong) value, pinned on purpose: INV-17 says this is income. E04's fix turns this red.
  const l = classificar(
    tx({ accountId: 'c6', amount: 500, description: 'Transferência recebida Inter', categoryId: '04000000' }),
    C6,
  );
  assert.equal(l.natureza, 'transferencia_interna');
});

test('E01-REQ-07g INV-17: a Pix into C6 described "Pagamento recebido" becomes pagamento_fatura (known gap INV-17, fixed by E04)', () => {
  // Today's (wrong) value, pinned on purpose: the /pagamento recebido/ match in natureza() applies to
  // every account type, not only cards. INV-17 says this deposit is income. E04's fix turns this red.
  const l = classificar(
    tx({ accountId: 'c6', amount: 500, description: 'Pagamento recebido', categoryId: '05070000', operationType: 'PIX' }),
    C6,
  );
  assert.equal(l.natureza, 'pagamento_fatura');
});
