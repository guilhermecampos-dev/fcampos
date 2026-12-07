import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classificar, dataLocal } from '../src/classificar.js';
import { detectarAssinaturas, chaveServico } from '../src/assinaturas.js';

const CONTA = { id: 'conta', type: 'BANK' };
const CARTAO = { id: 'cartao', type: 'CREDIT' };
const tx = (extra) => ({ id: 'x', accountId: 'conta', date: '2026-12-04T15:00:00.000Z', status: 'POSTED', ...extra });

test('data em horário de Brasília', () => {
  assert.equal(dataLocal('2027-07-28T03:00:00.000Z'), '2027-07-28');
  assert.equal(dataLocal('2026-12-01T02:59:00.000Z'), '2026-11-30');
});

test('conta: saída negativa vira gasto, com contraparte do Pix', () => {
  const l = classificar(
    tx({
      amount: -25.98,
      description: 'Pagamento com Pix IFOOD.COM AGENCIA',
      category: 'Food delivery',
      categoryId: '11020000',
      operationType: 'PIX',
      paymentData: { receiver: { name: 'IFOOD.COM AGENCIA' } },
    }),
    CONTA,
  );
  assert.equal(l.valor_centavos, -2598);
  assert.equal(l.natureza, 'gasto');
  assert.equal(l.categoria, 'Delivery');
  assert.equal(l.contraparte, 'IFOOD.COM AGENCIA');
});

test('Pix entre pessoas: nome sai da descrição', () => {
  const l = classificar(tx({ amount: -25, description: 'Pix enviado Fulana de Tal', categoryId: '05070000' }), CONTA);
  assert.equal(l.contraparte, 'Fulana de Tal');
  assert.equal(l.natureza, 'gasto');
});

test('pagamento de fatura não é gasto (conta e cartão)', () => {
  const naConta = classificar(
    tx({ amount: -100, description: 'Pagamento de fatura Cartão de crédito', categoryId: '07000000', operationType: 'OPERACAO_CREDITO' }),
    CONTA,
  );
  const noCartao = classificar(
    tx({ amount: -1025.34, description: 'Pagamento recebido', categoryId: '05100000', operationType: 'PAGAMENTO_FATURA', type: 'CREDIT' }),
    CARTAO,
  );
  assert.equal(naConta.natureza, 'pagamento_fatura');
  assert.equal(noCartao.natureza, 'pagamento_fatura');
});

test('rendimentos e transferência para mim mesmo ficam separados', () => {
  assert.equal(
    classificar(tx({ amount: 1.01, description: 'Rendimentos', categoryId: '03060000', operationType: 'RESGATE_APLIC_FINANCEIRA' }), CONTA).natureza,
    'rendimento',
  );
  assert.equal(classificar(tx({ amount: -30, description: 'Pix enviado Eu Mesmo', categoryId: '04000000' }), CONTA).natureza, 'transferencia_interna');
});

test('cartão: compra positiva vira saída, com final e parcela', () => {
  const l = classificar(
    tx({
      accountId: 'cartao',
      amount: 103.81,
      description: 'MERCADOLIVRE*MERC',
      categoryId: '08020000',
      operationType: 'PAGAMENTO',
      status: 'PENDING',
      creditCardMetadata: { cardNumber: '7739', totalInstallments: 5, installmentNumber: 4, billForecastDate: '2027-01', purchaseDate: '2026-09-02T10:00:00.000Z' },
    }),
    CARTAO,
  );
  assert.equal(l.valor_centavos, -10381);
  assert.equal(l.natureza, 'gasto');
  assert.equal(l.cartao_final, '7739');
  assert.deepEqual([l.parcela_numero, l.parcela_total, l.fatura_mes], [4, 5, '2027-01']);
  assert.equal(l.categoria, 'Eletrônicos');
});

test('cartão: estorno abate', () => {
  const l = classificar(tx({ amount: -20, description: 'Estorno', operationType: 'ESTORNO', categoryId: '11020000' }), CARTAO);
  assert.equal(l.valor_centavos, 2000);
  assert.equal(l.natureza, 'estorno');
});

test('categoria desconhecida cai no grupo ou no nome original', () => {
  assert.equal(classificar(tx({ amount: -1, categoryId: '19999999', category: 'X' }), CONTA).categoria, 'Transporte');
  assert.equal(classificar(tx({ amount: -1, categoryId: '99000000', category: 'Weird' }), CONTA).categoria, 'Weird');
});

test('chave do serviço ignora prefixo de adquirente e sufixos', () => {
  assert.equal(chaveServico('DL*GOOGLE GOOGLE'), 'google google');
  assert.equal(chaveServico('OPENAI *CHATGPT SUBSCR'), 'openai chatgpt');
  assert.equal(chaveServico('AmazonPrimeBR'), 'amazonprimebr');
});

const gasto = (data, valor, descricao, extra = {}) => ({
  natureza: 'gasto', data, valor_centavos: -valor, descricao, conta_id: 'cartao', categoria: 'Serviços digitais', categoria_pluggy_id: '09000000', ...extra,
});

test('assinatura: mensal com valor parecido; delivery e parcelas ficam de fora', () => {
  const linhas = [
    gasto('2026-09-22', 10340, 'OPENAI *CHATGPT SUBSCR'),
    gasto('2026-10-22', 10340, 'OPENAI *CHATGPT SUBSCR'),
    gasto('2026-11-22', 10990, 'OPENAI *CHATGPT SUBSCR'),
    // delivery: várias por mês
    gasto('2026-11-02', 3000, 'IFD*iFood'), gasto('2026-11-05', 2500, 'IFD*iFood'), gasto('2026-11-09', 4000, 'IFD*iFood'),
    gasto('2026-12-01', 3000, 'IFD*iFood'), gasto('2026-12-03', 2000, 'IFD*iFood'),
    // parcelado
    gasto('2026-10-28', 10381, 'MERCADOLIVRE*MERC', { parcela_total: 5 }),
    gasto('2026-11-28', 10381, 'MERCADOLIVRE*MERC', { parcela_total: 5 }),
    // nova
    gasto('2026-12-07', 11385, 'ANTHROPIC* CLAUDE SUB'),
  ];
  const r = detectarAssinaturas(linhas, { hoje: '2026-12-07' });
  assert.deepEqual(r.assinaturas.map((a) => a.servico), ['openai chatgpt']);
  assert.equal(r.assinaturas[0].mudou_valor, true);
  assert.equal(r.assinaturas[0].proxima_prevista, '2026-12-23');
  assert.deepEqual(r.possiveis_novas.map((a) => a.servico), ['anthropic claude']);
});
