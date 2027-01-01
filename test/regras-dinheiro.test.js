import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classificar, paraCentavos } from '../src/classificar.js';

// Money-rule invariants (INV-1, INV-3, INV-4, INV-17), with synthetic transactions only.
// `natureza` is what the API sums on (src/index.js): income = `receita`,
// spending = `gasto` minus `estorno`; everything else is neither. These tests pin `natureza` and
// `valor_centavos`; the sums themselves are proven against the real query in story E01-2.

const CONTA = { id: 'conta', type: 'BANK' };
const C6 = { id: 'c6', type: 'BANK' };
// Example banks: in these tests XP is connected to FCampos and Inter is not (INV-17).
const XP = { id: 'xp', type: 'BANK' };
const CARTAO = { id: 'cartao', type: 'CREDIT' };
const tx = (extra) => ({ id: 'x', accountId: 'conta', date: '2026-12-04T15:00:00.000Z', status: 'POSTED', ...extra });

// Synthetic CPFs with an invalid check digit, so they cannot belong to a real person.
const CPF_DONO = '12345678900';
const CPF_PARCEIRA = '98765432100';
// Sender as Pluggy reports it. `banco` is the sending bank's code: 348 is XP, 077 is Inter.
const pagador = (name, cpf, banco) => ({
  payer: { name, routingNumber: banco, documentNumber: { type: 'CPF', value: cpf } },
});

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
  assert.deepEqual([naConta.valor_centavos, noCartao.valor_centavos], [-102534, 102534]);
});

test('E01-REQ-07c INV-3: a transfer between own connected accounts is neither spending nor income', () => {
  // XP to C6: both accounts are connected to FCampos, so this stays internal after E04 too.
  const saida = classificar(
    tx({ accountId: 'xp', amount: -500, description: 'Transferência enviada', categoryId: '04000000' }),
    XP,
  );
  const entrada = classificar(
    tx({ accountId: 'c6', amount: 500, description: 'Transferência recebida', categoryId: '04000000', paymentData: pagador('Dono Sintetico', CPF_DONO, '348') }),
    C6,
  );
  assert.equal(saida.natureza, 'transferencia_interna');
  assert.equal(entrada.natureza, 'transferencia_interna');
  assert.deepEqual([saida.valor_centavos, entrada.valor_centavos], [-50000, 50000]);
});

test('E01-REQ-07c INV-3: investment applications and redemptions are internal by operationType alone', () => {
  // No categoryId, and a description no other rule matches: only operationType can decide.
  const aplicacao = classificar(tx({ amount: -300, description: 'CDB Sintetico', operationType: 'APLICACAO_FINANCEIRA' }), CONTA);
  const resgate = classificar(tx({ amount: 310.5, description: 'CDB Sintetico', operationType: 'RESGATE_APLIC_FINANCEIRA' }), CONTA);
  assert.equal(aplicacao.natureza, 'transferencia_interna');
  assert.equal(resgate.natureza, 'transferencia_interna');
  assert.deepEqual([aplicacao.valor_centavos, resgate.valor_centavos], [-30000, 31050]);
});

test('E01-REQ-07d INV-4: a card refund (estorno) is positive and reduces spending', () => {
  const compra = classificar(tx({ amount: 50, description: 'Loja', categoryId: '08000000' }), CARTAO);
  const estorno = classificar(tx({ amount: -20, description: 'ESTORNO Loja', operationType: 'ESTORNO', categoryId: '08000000' }), CARTAO);
  assert.equal(estorno.natureza, 'estorno');
  assert.equal(compra.natureza, 'gasto');
  assert.equal(compra.valor_centavos, -5000);
  assert.equal(estorno.valor_centavos, 2000);
});

test('E01-REQ-07e INV-4: yields (rendimentos) stay out of income', () => {
  const porCategoria = classificar(tx({ amount: 1.01, description: 'Rend Pago Aplic', categoryId: '03060000' }), CONTA);
  const porDescricao = classificar(tx({ amount: 0.37, description: 'Rendimento' }), CONTA);
  assert.equal(porCategoria.natureza, 'rendimento');
  assert.equal(porDescricao.natureza, 'rendimento');
  assert.deepEqual([porCategoria.valor_centavos, porDescricao.valor_centavos], [101, 37]);
});

test('E01-REQ-07f INV-17: an incoming Pix into C6 with no special category counts as income', () => {
  // natureza() does not read the sender: any positive credit without a special category is income.
  // Whether a Pix from the owner's own CPF should count is for E04 to decide.
  const l = classificar(
    tx({
      accountId: 'c6',
      amount: 500,
      description: 'Pix recebido Parceira Sintetica',
      categoryId: '05070000',
      operationType: 'PIX',
      paymentData: pagador('Parceira Sintetica', CPF_PARCEIRA, '077'),
    }),
    C6,
  );
  assert.equal(l.natureza, 'receita');
  assert.equal(l.valor_centavos, 50000);
});

test('E01-REQ-07g INV-17: same-person deposit from Inter into C6 stays transferencia_interna (known gap INV-17, fixed by E04)', () => {
  // Today's (wrong) value, pinned on purpose: INV-17 says this is income. E04's fix turns this red.
  // Same input as E01-REQ-07c's incoming leg except the origin: Inter is not connected to FCampos.
  // E04's rule is "the money comes from an account outside FCampos", not "the destination is C6":
  // XP to C6 (E01-REQ-07c) must stay internal, or INV-3 breaks.
  const l = classificar(
    tx({ accountId: 'c6', amount: 500, description: 'Transferência recebida', categoryId: '04000000', paymentData: pagador('Dono Sintetico', CPF_DONO, '077') }),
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
