// Transforma uma transação da Pluggy numa linha do FCampos.
// Funções puras: sem banco, sem rede. Testadas em test/classificar.test.js.

const FUSO = 'America/Sao_Paulo';
const formatoData = new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit' });

/** ISO (UTC) -> 'YYYY-MM-DD' no horário de Brasília. */
export function dataLocal(iso) {
  if (!iso) return null;
  return formatoData.format(new Date(iso));
}

/** Reais (número) -> centavos (inteiro). */
export function paraCentavos(valor) {
  if (typeof valor !== 'number' || Number.isNaN(valor)) return null;
  return Math.round(valor * 100);
}

// Categorias da Pluggy (vêm em inglês) -> português.
// Por id exato primeiro; se não houver, pelo grupo (2 primeiros dígitos); senão fica o nome original.
const CATEGORIAS_POR_ID = {
  '01000000': 'Renda',
  '03060000': 'Rendimentos',
  '04000000': 'Transferência entre contas próprias',
  '05000000': 'Transferências',
  '05070000': 'Pix',
  '05100000': 'Pagamento de fatura',
  '07000000': 'Serviços',
  '07010000': 'Telefone e internet',
  '07020003': 'Cursos',
  '07030000': 'Academia e bem-estar',
  '08020000': 'Eletrônicos',
  '09000000': 'Serviços digitais',
  '10000000': 'Mercado',
  '11020000': 'Delivery',
  '12020000': 'Hospedagem',
  '17030000': 'Utilidades domésticas',
  '18000000': 'Saúde',
  '18020000': 'Farmácia',
  '19010000': 'Táxi e apps de transporte',
  '19030000': 'Aluguel de carro',
  '19040000': 'Bicicleta e patinete',
  '19050001': 'Combustível',
};
const CATEGORIAS_POR_GRUPO = {
  '01': 'Renda',
  '02': 'Empréstimos e financiamentos',
  '03': 'Investimentos',
  '04': 'Transferência entre contas próprias',
  '05': 'Transferências',
  '06': 'Obrigações legais',
  '07': 'Serviços',
  '08': 'Compras',
  '09': 'Serviços digitais',
  '10': 'Mercado',
  '11': 'Alimentação',
  '12': 'Viagem',
  '13': 'Doações',
  '14': 'Apostas',
  '15': 'Impostos',
  '16': 'Tarifas bancárias',
  '17': 'Casa',
  '18': 'Saúde',
  '19': 'Transporte',
};

export function categoriaEmPortugues(categoryId, category) {
  if (!categoryId) return category || 'Sem categoria';
  return CATEGORIAS_POR_ID[categoryId] || CATEGORIAS_POR_GRUPO[categoryId.slice(0, 2)] || category || 'Sem categoria';
}

/**
 * Natureza do lançamento, que decide se ele conta como gasto/receita:
 *  - pagamento_fatura e transferencia_interna: dinheiro mudando de bolso, não é gasto nem receita.
 *  - rendimento: separado das receitas para não poluir (o Mercado Pago gera um por dia).
 *  - estorno: devolução; abate dos gastos.
 */
export function natureza(t, valorCentavos) {
  const id = t.categoryId || '';
  const op = t.operationType || '';
  const desc = (t.description || '').toLowerCase();

  if (op === 'PAGAMENTO_FATURA' || id.startsWith('0510') || /pagamento de fatura|pagamento recebido/.test(desc)) {
    return 'pagamento_fatura';
  }
  if (op === 'ESTORNO') return 'estorno';
  if (id.startsWith('0306') || /^rendimentos?\b/.test(desc)) return 'rendimento';
  if (id === '04000000' || op === 'RESGATE_APLIC_FINANCEIRA' || op === 'APLICACAO_FINANCEIRA') {
    return 'transferencia_interna';
  }
  return valorCentavos < 0 ? 'gasto' : 'receita';
}

const PREFIXOS_PIX = /^(pix enviado|pix recebido|pagamento com pix|transfer[eê]ncia (enviada|recebida)|pagamento|compra de)\s+/i;

/** Com quem foi a transação: recebedor/pagador do Pix, estabelecimento ou a própria descrição. */
export function contraparte(t, valorCentavos) {
  const pd = t.paymentData;
  const nome = valorCentavos < 0 ? pd?.receiver?.name || pd?.payer?.name : pd?.payer?.name || pd?.receiver?.name;
  if (nome) return nome.trim();
  if (t.merchant?.name) return t.merchant.name.trim();
  const desc = (t.description || '').trim();
  const semPrefixo = desc.replace(PREFIXOS_PIX, '');
  return semPrefixo || desc || null;
}

/** Converte a transação crua da Pluggy (+ a conta dela) numa linha da tabela `transacoes`. */
export function classificar(t, conta) {
  const ehCartao = conta.type === 'CREDIT';
  const bruto = paraCentavos(t.amount) ?? 0;
  // Conta: saída já vem negativa. Cartão: compra vem positiva -> invertemos para "saiu do bolso".
  const valor = ehCartao ? -bruto : bruto;
  const cc = t.creditCardMetadata || null;
  const final = cc?.cardNumber ? String(cc.cardNumber).replace(/\D/g, '').slice(-4) || null : null;
  const totalParcelas = cc?.totalInstallments > 1 ? cc.totalInstallments : null;

  return {
    id: t.id,
    conta_id: t.accountId || conta.id,
    data: dataLocal(t.date),
    data_hora: t.date || null,
    descricao: t.description || t.descriptionRaw || '',
    valor_centavos: valor,
    natureza: natureza(t, valor),
    categoria: categoriaEmPortugues(t.categoryId, t.category),
    categoria_pluggy: t.category || null,
    categoria_pluggy_id: t.categoryId || null,
    operacao: t.operationType || null,
    status: t.status || null,
    contraparte: contraparte(t, valor),
    cartao_final: final,
    parcela_numero: totalParcelas ? cc.installmentNumber ?? null : null,
    parcela_total: totalParcelas,
    fatura_mes: cc?.billForecastDate || null,
    compra_data: cc?.purchaseDate ? dataLocal(cc.purchaseDate) : null,
    bruto: JSON.stringify(t),
  };
}
